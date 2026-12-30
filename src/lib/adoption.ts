/* =============================================================
   AI Use-Case Studio — PEOPLE CHECK, CALL and ADOPTION PLAN
   Pure, deterministic. No React, no IO.

   The engine scores the use case. This module asks whether the
   people and process around it are ready, then combines the two:

     engine verdict (BUILD / REFINE / PARK)   — never changed here
   + people check (six questions)
   = call (GO / GO WITH CONDITIONS / HOLD / NO-GO / NOT CALLED YET)

   The rules are plain on purpose, so anyone can argue with them:
   - The weakest answer on owner, managers or time blocks a GO.
     Good answers elsewhere never average it out.
   - Middling answers on all three also block: nobody has committed.
   - Any other answer short of the best one is a condition to close
     before the pilot. So is any warning the engine raised.
   - An unanswered question is never read as a yes.
   These are judgment rules, not findings from a study.
   ============================================================= */

import type { Evaluation, UseCase } from "./engine";

/* ------------------------- the check ------------------------ */

export type CheckKey = "owner" | "managers" | "time" | "workflow" | "measure" | "history";
export type Level = "strong" | "partial" | "weak";

export interface CheckOption { value: Level; label: string; }
export interface CheckQuestion {
  key: CheckKey;
  label: string;
  question: string;
  options: CheckOption[];
  /** true = the weakest answer blocks a GO, as do middling answers on all of these. */
  blocks: boolean;
}

export const CHECKS: CheckQuestion[] = [
  {
    key: "owner", label: "Owner", blocks: true,
    question: "Who owns the result after launch?",
    options: [
      { value: "strong", label: "One named person" },
      { value: "partial", label: "A team or committee shares it" },
      { value: "weak", label: "Nobody yet" },
    ],
  },
  {
    key: "managers", label: "Managers", blocks: true,
    question: "Where do the managers of the people affected stand?",
    options: [
      { value: "strong", label: "On board, and will run their team differently" },
      { value: "partial", label: "Aware of it, not committed" },
      { value: "weak", label: "Skeptical or against it" },
    ],
  },
  {
    key: "time", label: "Time", blocks: true,
    question: "Is there time for people to learn it and review its output?",
    options: [
      { value: "strong", label: "Time is set aside" },
      { value: "partial", label: "Expected on top of normal work" },
      { value: "weak", label: "No time identified" },
    ],
  },
  {
    key: "workflow", label: "New way of working", blocks: false,
    question: "Is the new way of working written down, including who checks the output?",
    options: [
      { value: "strong", label: "Written down" },
      { value: "partial", label: "Talked through, not written" },
      { value: "weak", label: "Not discussed" },
    ],
  },
  {
    key: "measure", label: "Measuring use", blocks: false,
    question: "How will you know people are using it?",
    options: [
      { value: "strong", label: "A usage measure and a reviewer are agreed" },
      { value: "partial", label: "There is an idea, nothing agreed" },
      { value: "weak", label: "No plan to measure use" },
    ],
  },
  {
    key: "history", label: "Past attempts", blocks: false,
    question: "Has something like this stalled here before?",
    options: [
      { value: "strong", label: "No, or it did and the cause is fixed" },
      { value: "partial", label: "Yes, and we know why" },
      { value: "weak", label: "Yes, and nobody has said why" },
    ],
  },
];

export type AdoptionInputs = Record<CheckKey, Level | ""> & { ownerName: string };

export const blankAdoption = (): AdoptionInputs => ({
  owner: "", managers: "", time: "", workflow: "", measure: "", history: "", ownerName: "",
});

/** Read the check off a saved or imported payload. The payload is untrusted
 *  (Zod passes unknown keys through), so anything that isn't a known answer
 *  becomes "not answered" — never a pass. */
export function readAdoption(payload: unknown): AdoptionInputs {
  const out = blankAdoption();
  const raw = (payload as { adoption?: unknown } | null | undefined)?.adoption;
  if (!raw || typeof raw !== "object") return out;
  const src = raw as Record<string, unknown>;
  for (const c of CHECKS) {
    const v = src[c.key];
    if (c.options.some((o) => o.value === v)) out[c.key] = v as Level;
  }
  if (typeof src.ownerName === "string") out.ownerName = src.ownerName.slice(0, 200);
  return out;
}

/* ------------------------- readiness ------------------------ */

export type ReadinessStatus = "READY" | "GAPS" | "BLOCKED" | "INCOMPLETE" | "NOT ASSESSED";

export interface Finding { key: CheckKey; label: string; answer: string; fix: string; }
export interface Readiness {
  status: ReadinessStatus;
  blockers: Finding[];
  gaps: Finding[];
  unanswered: CheckQuestion[];
}

/** What closes each finding. Written as something a person could check off. */
const FIX: Record<CheckKey, { partial: string; weak: string }> = {
  owner: {
    partial: "Pick one person from the group to own the result, and put their name on it.",
    weak: "Name one person who owns the result after launch.",
  },
  managers: {
    partial: "Get each affected manager to say what their team will do differently, and from when.",
    weak: "Sit down with the managers who object. Change the plan or settle the objection before building.",
  },
  time: {
    partial: "Take something off people's plates for the pilot, so learning and review are not extra work.",
    weak: "Agree how many hours a week training and review need, and who gives them up.",
  },
  workflow: {
    partial: "Write down the new steps, who checks the output, and what happens when it is wrong.",
    weak: "Walk through the job with the people who do it, then write down the new steps and who checks the output.",
  },
  measure: {
    partial: "Agree on one usage measure and who reviews it each week.",
    weak: "Choose one usage measure, record today's starting point, and name who reviews it.",
  },
  history: {
    partial: "Write down why the last attempt stalled and what is different this time.",
    weak: "Ask the people who were there why the last attempt stalled, before repeating it.",
  },
};

export function assessAdoption(a: AdoptionInputs): Readiness {
  const blockers: Finding[] = [];
  const gaps: Finding[] = [];
  const unanswered: CheckQuestion[] = [];
  for (const c of CHECKS) {
    const v = a[c.key];
    if (!v) { unanswered.push(c); continue; }
    if (v === "strong") {
      // "One named person" with no name on it is a claim, not an owner.
      if (c.key === "owner" && !a.ownerName.trim())
        gaps.push({ key: c.key, label: c.label, answer: c.options[0].label, fix: "Put the owner's name on the plan." });
      continue;
    }
    const f: Finding = {
      key: c.key, label: c.label,
      answer: c.options.find((o) => o.value === v)!.label,
      fix: FIX[c.key][v],
    };
    (v === "weak" && c.blocks ? blockers : gaps).push(f);
  }
  // A committee owner, uncommitted managers and no protected time: none is a
  // stop alone, but together nobody has committed to anything.
  if (CHECKS.filter((c) => c.blocks).every((c) => a[c.key] === "partial")) {
    const moved = gaps.filter((g) => CHECKS.some((c) => c.key === g.key && c.blocks));
    blockers.push(...moved);
    gaps.splice(0, gaps.length, ...gaps.filter((g) => !moved.includes(g)));
  }
  const status: ReadinessStatus =
    unanswered.length === CHECKS.length ? "NOT ASSESSED"
    : blockers.length ? "BLOCKED"
    : unanswered.length ? "INCOMPLETE"
    : gaps.length ? "GAPS"
    : "READY";
  return { status, blockers, gaps, unanswered };
}

/* -------------------------- the call ------------------------ */

export type CallName = "GO" | "GO WITH CONDITIONS" | "HOLD" | "NO-GO" | "NOT CALLED YET";
/** `blocking` must be settled first; `open` still has to close before the pilot. */
export interface Call { call: CallName; why: string; blocking: string[]; open: string[]; }

const list = (xs: string[]): string =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const names = (fs: { label: string }[]) => list(fs.map((f) => f.label.toLowerCase()));

/** The engine's own warnings count too: a BUILD that still carries a flag is
 *  never a clean GO, however ready the people are. */
export function makeCall(ev: Pick<Evaluation, "verdict" | "flags">, r: Readiness): Call {
  const blocking = r.blockers.map((f) => f.fix);
  const warnings = ev.flags.map((f) => f.text);
  const open = [...r.gaps.map((f) => f.fix), ...warnings];
  // Unanswered questions are listed once the check has been started.
  const questions = r.status === "NOT ASSESSED" ? [] : r.unanswered.map((c) => `Answer: ${c.question}`);

  if (ev.verdict === "PARK")
    return { call: "NO-GO", why: "The use case itself doesn't hold up yet, so there is nothing for people to adopt. Fix the weak scores first.", blocking: [], open: [] };
  if (ev.verdict === "REFINE")
    return { call: "HOLD", why: "The use case needs work before anyone builds it. Fix what the score flagged, then score it again.", blocking, open: [...open, ...questions] };
  if (r.status === "BLOCKED")
    return {
      call: "HOLD",
      why: `The use case is worth building. The organization isn't ready to use it: ${names(r.blockers)} ${r.blockers.length === 1 ? "is" : "are"} blocking.`,
      blocking, open: [...open, ...questions],
    };
  if (r.unanswered.length)
    return {
      call: "NOT CALLED YET",
      why: `The use case scores as a build, but the people check isn't finished. ${r.unanswered.length} of ${CHECKS.length} questions ${r.unanswered.length === 1 ? "is" : "are"} open.`,
      blocking: [], open: [...r.unanswered.map((c) => `Answer: ${c.question}`), ...open],
    };
  if (open.length)
    return {
      call: "GO WITH CONDITIONS",
      why: `The use case is worth building. ${open.length === 1 ? "One thing has" : `${open.length} things have`} to be settled before the pilot starts.`,
      blocking: [], open,
    };
  return { call: "GO", why: "The use case is worth building, and the people and process around it are ready.", blocking: [], open: [] };
}

/* ----------------------- adoption plan ---------------------- */

export interface AdoptionAction { action: string; who: string; done: string; }
export interface AdoptionPhase { phase: string; goal: string; actions: AdoptionAction[]; }
export interface AdoptionPlan { phases: AdoptionPhase[]; note: string; }

const WHO: Record<CheckKey, string> = {
  owner: "Sponsor", managers: "Sponsor", time: "Affected managers",
  workflow: "Owner and the people who do the job", measure: "Owner", history: "Owner",
};
const DONE: Record<CheckKey, string> = {
  owner: "One name is on the plan, and that person has agreed.",
  managers: "Each affected manager has said yes in their own words.",
  time: "The hours are on the calendar and something else has moved.",
  workflow: "Someone who does the job can follow the written steps without help.",
  measure: "The measure, today's starting point and the reviewer are written down.",
  history: "The reason is written down, with what changes this time.",
};

/** Four phases. Open findings become the first phase's work; the rest is the
 *  minimum any rollout needs, filled in from the case. No targets are invented:
 *  where a number is needed, the plan says who sets it. */
export function buildAdoptionPlan(uc: UseCase, a: AdoptionInputs): AdoptionPlan {
  const r = assessAdoption(a);
  const named = a.ownerName.trim();
  const owner = a.owner === "strong" && named ? named : "Owner";
  // A function, not a string: a typed name like "R&D $& lead" would otherwise be
  // read as a replacement pattern ($&, $1, $$) instead of inserted as written.
  const who = (k: CheckKey) => WHO[k].replace(/^Owner/, () => owner);
  const users = uc.users.trim().replace(/[.\s]+$/, "") || "The people who will use it";
  const bar = uc.acceptanceBar.trim();

  const before: AdoptionAction[] = [
    ...[...r.blockers, ...r.gaps].map((f) => ({ action: f.fix, who: who(f.key), done: DONE[f.key] })),
    ...r.unanswered.map((c) => ({ action: `Answer the open question: ${c.question}`, who: "Sponsor", done: "The answer is recorded in the people check." })),
    {
      action: `Tell the people affected what is changing, what isn't, and why. People affected: ${users}.`,
      who: "Affected managers",
      done: "They heard it from their own manager before the pilot started.",
    },
  ];

  const review =
    uc.oversight === "required" ? "Every output is checked by a person before it is used. Record what they change and why."
    : uc.oversight === "spot-check" ? "Check a sample of outputs each week. Record what was wrong and why."
    : uc.oversight === "none" ? "Check a sample of outputs during the pilot, even though the plan is to run without review later."
    : "Agree who checks the outputs and how many, then log what was wrong and why.";

  return {
    phases: [
      { phase: "Before the pilot", goal: "Clear what would stop people using it.", actions: before },
      {
        phase: "During the pilot", goal: "Learn how the work changes while it is still cheap to adjust.",
        actions: [
          { action: "Start with a small group that includes at least one skeptic.", who: owner, done: "The group is named, and the skeptic agreed to take part." },
          { action: review, who: "Pilot group", done: "Corrections are logged and looked at every week." },
          { action: "Hold a short weekly session on what got in the way, and fix one thing each time.", who: owner, done: "Each session ends with one change made." },
        ],
      },
      {
        phase: "At launch", goal: "Make the new way the normal way.",
        actions: [
          { action: bar ? "Launch only once the acceptance bar is met, first on the test set and then on pilot work." : "Set an acceptance bar, then launch only once it is met on real work.", who: "Sponsor", done: bar ? `The bar is met: ${bar}` : "The bar is written down and met." },
          { action: "Train people on their own work, not on sample data.", who: "Affected managers", done: "Each person has finished one real task with it." },
          { action: "Set a date to retire the old way, and say what happens if the tool is down.", who: owner, done: "The date and the fallback steps are published." },
        ],
      },
      {
        phase: "First 90 days", goal: "Find out whether it stuck, and act on the answer.",
        actions: [
          { action: "Review use every week: of the work that could go through the tool, how much does?", who: owner, done: "The weekly number is visible to the sponsor and the managers." },
          { action: "Talk to the people who stopped using it, or never started.", who: "Affected managers", done: "Their reasons are written down and sorted into fix, train or leave alone." },
          { action: "Decide at day 90 whether to expand, fix or stop, against a target the owner set before launch.", who: "Sponsor", done: "The decision and the reason are recorded." },
        ],
      },
    ],
    note: "These are practical starting points, not a guarantee of adoption. The plan sets no usage target because that number belongs to the owner.",
  };
}

/* ------------------------- markdown ------------------------- */

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

export function adoptionToMarkdown(uc: UseCase, ev: Pick<Evaluation, "verdict" | "flags">, a: AdoptionInputs): string {
  const r = assessAdoption(a);
  const call = makeCall(ev, r);
  const out: string[] = [`**Call: ${call.call}.** ${call.why}`, ""];
  if (call.blocking.length) out.push("**Blocking:**", ...call.blocking.map((c) => `- ${c}`), "");
  if (call.open.length) out.push(call.blocking.length ? "**Also open:**" : "**Open:**", ...call.open.map((c) => `- ${c}`), "");
  if (ev.verdict === "PARK") return out.join("\n");
  if (r.status === "NOT ASSESSED") return [...out, "_The adoption plan is written once the people check has been answered._", ""].join("\n");
  const plan = buildAdoptionPlan(uc, a);
  plan.phases.forEach((p) => {
    out.push(`### ${p.phase}`, `*${p.goal}*`, "", "| Action | Who | Done when |", "| --- | --- | --- |");
    p.actions.forEach((x) => out.push(`| ${cell(x.action)} | ${cell(x.who)} | ${cell(x.done)} |`));
    out.push("");
  });
  out.push(`_${plan.note}_`, "");
  return out.join("\n");
}
