import { describe, it, expect } from "vitest";
import { evaluate, type EvalFlag, type UseCase, type Verdict } from "./engine";
import { EXAMPLES } from "./examples";
import { blankEngagement, buildRiskRegister, buildSow, deliveryKitToMarkdown } from "./deliverykit";
import { buildDeck, deckToText } from "./deck";
import { DEMO_SCENARIOS } from "./demo";
import {
  CHECKS, adoptionToMarkdown, assessAdoption, blankAdoption, buildAdoptionPlan, makeCall, readAdoption,
  type AdoptionInputs, type CheckKey, type Level,
} from "./adoption";

const all = (v: Level, over: Partial<AdoptionInputs> = {}): AdoptionInputs =>
  ({ owner: v, managers: v, time: v, workflow: v, measure: v, history: v, ownerName: "Dana", ...over });
const at = (verdict: Verdict, flags: EvalFlag[] = []) => ({ verdict, flags });
const callFor = (a: AdoptionInputs) => makeCall(at("BUILD"), assessAdoption(a)).call;
const policy = EXAMPLES[0]; // the pinned 77 / BUILD reference case

describe("the call, over every possible answer set", () => {
  // 4^6 = 4096 combinations: small enough to check the rules outright.
  const levels = ["", "weak", "partial", "strong"] as const;
  const every: AdoptionInputs[] = CHECKS.reduce<AdoptionInputs[]>(
    (acc, c) => acc.flatMap((a) => levels.map((v) => ({ ...a, [c.key]: v }))), [{ ...blankAdoption(), ownerName: "Dana" }]);

  it("GO only when all six answers are the best one", () => {
    expect(every).toHaveLength(4096);
    expect(every.filter((a) => callFor(a) === "GO")).toEqual([all("strong")]);
  });
  it("HOLD exactly when owner, managers or time is weakest, or all three are middling", () => {
    for (const a of every) {
      const core = [a.owner, a.managers, a.time];
      const blocked = core.includes("weak") || core.every((v) => v === "partial");
      expect(callFor(a) === "HOLD").toBe(blocked);
    }
  });
  it("an open question never reads as a yes", () => {
    for (const a of every.filter((x) => CHECKS.some((c) => !x[c.key])))
      expect(["HOLD", "NOT CALLED YET"]).toContain(callFor(a));
  });
  it("REFINE and PARK can never be talked into a go", () => {
    for (const a of every) {
      expect(makeCall(at("REFINE"), assessAdoption(a)).call).toBe("HOLD");
      expect(makeCall(at("PARK"), assessAdoption(a)).call).toBe("NO-GO");
    }
  });
  it("improving one answer never makes the call worse", () => {
    const rank = { "NO-GO": 0, HOLD: 1, "NOT CALLED YET": 2, "GO WITH CONDITIONS": 3, GO: 4 };
    const up: Record<string, Level> = { weak: "partial", partial: "strong" };
    for (const a of every) for (const c of CHECKS) {
      const v = a[c.key];
      if (v && up[v]) expect(rank[callFor({ ...a, [c.key]: up[v] })]).toBeGreaterThanOrEqual(rank[callFor(a)]);
    }
  });
});

describe("from the Fable review (2026-12-22)", () => {
  const eng = blankEngagement();
  const flagged: UseCase = { ...policy, acceptanceBar: "", dataSensitivity: "regulated", oversight: "none", scores: { ...policy.scores, value: 5, dataReadiness: 2, risk: 5 } };
  it("a BUILD that still carries engine warnings is never a clean GO", () => {
    const ev = evaluate(flagged);
    expect(ev.verdict).toBe("BUILD");
    expect(ev.flags.length).toBe(3);
    const c = makeCall(ev, assessAdoption(all("strong")));
    expect(c.call).toBe("GO WITH CONDITIONS");
    for (const f of ev.flags) expect(c.open).toContain(f.text);
  });
  it("a named owner needs a name", () => {
    expect(callFor(all("strong", { ownerName: "  " }))).toBe("GO WITH CONDITIONS");
  });
  it("HOLD lists the blockers first and still lists the gaps", () => {
    const c = makeCall(at("BUILD"), assessAdoption(all("strong", { owner: "weak", workflow: "weak", measure: "partial" })));
    expect([c.call, c.blocking.length, c.open.length]).toEqual(["HOLD", 1, 2]);
  });
  it("three middling core answers hold, and leave the other gaps open", () => {
    const c = makeCall(at("BUILD"), assessAdoption(all("partial")));
    expect([c.call, c.blocking.length, c.open.length]).toEqual(["HOLD", 3, 3]);
  });
  it("claims nothing about oversight that wasn't entered", () => {
    expect(JSON.stringify(buildAdoptionPlan({ ...policy, oversight: "" }, all("strong")))).not.toContain("run without review");
  });
  it("a parked case gets no people fixes in the risk register", () => {
    const parked = DEMO_SCENARIOS[2];
    expect(buildRiskRegister(parked.uc, all("weak"))).toEqual(buildRiskRegister(parked.uc));
  });
  it("the markdown gives the same call as the screen when the check is blank", () => {
    const refine = { ...policy, thresholds: { build: 90, refine: 45 } };
    expect(adoptionToMarkdown(refine, evaluate(refine), blankAdoption())).toContain("**Call: HOLD.**");
  });
  it("the deck summary leads with the call", () => {
    const s = buildDeck(policy, evaluate(policy), eng, all("weak")).slides[1];
    expect(s.kind === "summary" && s.bullets[0]).toMatch(/^Call: HOLD/);
  });
  it("the score text never calls one dimension both a strength and the weakest", () => {
    for (const uc of EXAMPLES) {
      const ev = evaluate(uc);
      const weakest = [...ev.contribs].sort((a, b) => a.score - b.score)[0].label.toLowerCase();
      expect(ev.verdictWhy.split(weakest).length - 1).toBeLessThanOrEqual(1); // the critical-flag sentence names no weakest
    }
  });
});

describe("the check never touches the score", () => {
  it("leaves the pinned 77 / BUILD case alone, whatever the answers", () => {
    const ev = evaluate({ ...policy, adoption: all("weak") } as UseCase);
    expect(Math.round(ev.composite)).toBe(77);
    expect(ev.verdict).toBe("BUILD");
  });
});

describe("readAdoption on untrusted payloads", () => {
  it("treats junk as unanswered, never as a pass", () => {
    for (const junk of [null, undefined, 3, {}, { adoption: null }, { adoption: "strong" }, { adoption: { owner: "GREAT", managers: 5, time: { a: 1 }, ownerName: 9 } }])
      expect(readAdoption(junk)).toEqual(blankAdoption());
  });
  it("round-trips a saved check through JSON", () => {
    const a = all("partial", { ownerName: "Ops lead" });
    expect(readAdoption(JSON.parse(JSON.stringify({ ...policy, adoption: a })))).toEqual(a);
  });
});

describe("adoption plan", () => {
  it("turns every open finding into an action before the build", () => {
    const a = all("weak", { measure: "", ownerName: "" });
    const r = assessAdoption(a);
    const first = buildAdoptionPlan(policy, a).phases[0].actions.map((x) => x.action).join("\n");
    for (const f of [...r.blockers, ...r.gaps]) expect(first).toContain(f.fix);
    for (const q of r.unanswered) expect(first).toContain(q.question);
  });
  it("uses the owner's name only when one person owns it", () => {
    const text = (a: AdoptionInputs) => JSON.stringify(buildAdoptionPlan(policy, a));
    expect(text(all("strong", { ownerName: "Dana" }))).toContain("Dana");
    expect(text(all("strong", { owner: "partial", ownerName: "Dana" }))).not.toContain("Dana");
  });
  it("inserts an owner name literally, even when it looks like a replacement pattern (N10)", () => {
    for (const name of ["R&D $& lead", "Team $1", "$$ desk", "$` and $'"]) {
      // Workflow, measure and history are open, so their actions are the owner's to do.
      const plan = buildAdoptionPlan(policy, all("partial", { owner: "strong", managers: "strong", time: "strong", ownerName: name }));
      const whos = plan.phases[0].actions.map((x) => x.who);
      expect(whos).toContain(`${name} and the people who do the job`);
      expect(whos).toContain(name);
      expect(whos.join("\n")).not.toContain("Owner"); // the placeholder was replaced, and "$&" did not put it back
    }
  });
  it("invents no percentages", () => {
    const text = JSON.stringify(buildAdoptionPlan({ ...policy, acceptanceBar: "", users: "" }, all("weak")));
    expect(text).not.toMatch(/\d+\s?%/);
  });
});

describe("exports", () => {
  const eng = blankEngagement();
  it("are unchanged when the check hasn't been answered", () => {
    expect(buildSow(policy, eng, blankAdoption())).toEqual(buildSow(policy, eng));
    expect(buildRiskRegister(policy, blankAdoption())).toEqual(buildRiskRegister(policy));
    expect(buildDeck(policy, evaluate(policy), eng, blankAdoption())).toEqual(buildDeck(policy, evaluate(policy), eng));
  });
  it("carry a HOLD into the SOW, the risk register, the deck and the markdown", () => {
    const a = all("strong", { owner: "weak" });
    expect(buildSow(policy, eng, a).sections[0].heading).toBe("Adoption note");
    expect(buildRiskRegister(policy, a).risks.find((r) => r.category === "Adoption")?.likelihood).toBe("High");
    expect(deckToText(buildDeck(policy, evaluate(policy), eng, a))).toContain("HOLD");
    expect(deliveryKitToMarkdown(policy, eng, a)).toContain("**Call: HOLD.**");
  });
  it("keep a table row on one line when typed text has pipes or line breaks", () => {
    const md = adoptionToMarkdown({ ...policy, users: "Sales | Ops\nand Finance" }, at("BUILD"), all("strong"));
    expect(md).toContain("Sales \\| Ops and Finance");
  });
  it("write no adoption plan for a parked case", () => {
    expect(adoptionToMarkdown(policy, at("PARK"), all("weak"))).not.toContain("Before the pilot");
  });
});

describe("demo scenarios", () => {
  it("land on the three calls the tabs promise", () => {
    expect(DEMO_SCENARIOS.map((s) => [evaluate(s.uc).verdict, makeCall(evaluate(s.uc), assessAdoption(s.adoption)).call]))
      .toEqual([["BUILD", "HOLD"], ["BUILD", "GO"], ["PARK", "NO-GO"]]);
  });
  it("have every people-check question answered", () => {
    for (const s of DEMO_SCENARIOS) for (const c of CHECKS) expect(s.adoption[c.key as CheckKey]).not.toBe("");
  });
});
