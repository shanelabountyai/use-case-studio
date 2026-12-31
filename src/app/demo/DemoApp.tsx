"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { evaluate, type Contrib, type DimKey, type UseCase } from "@/lib/engine";
import { assessAdoption, makeCall, type AdoptionInputs } from "@/lib/adoption";
import { blankEngagement } from "@/lib/deliverykit";
import { DEMO_SCENARIOS } from "@/lib/demo";
import { C, MONO, SANS, btn } from "../studio/theme";
import { Eyebrow, PanelShell } from "../studio/components/atoms";
import { EvaluateStage } from "../studio/components/EvaluateStage";
import { CallCard, PeopleCheck } from "../studio/components/PeopleCheck";
import { AdoptionPlanSection, DeliveryPlanSection, RiskRegisterSection } from "../studio/components/DeliverSections";

const STEPS = ["The ask", "The score", "People check", "Delivery plan", "Adoption plan"];
const engagement = blankEngagement();

/* The engine's label for cost is "Cost / effort (inverse)", which only makes
   sense next to the scoring form. Here it is read cold, so say what a low score
   means. Wording only: the score shown is the engine's. */
const lowScoreLine = (c: Contrib) =>
  c.key === "cost"
    ? `Cost and effort scored ${c.score} out of 5. A low score here means expensive to build and run.`
    : `${c.label} scored ${c.score} out of 5.`;

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="mb-3">
    <dt className="text-sm font-semibold">{label}</dt>
    <dd className="text-sm leading-relaxed">{children}</dd>
  </div>
);

export function DemoApp() {
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(0);
  const [uc, setUc] = useState<UseCase>(DEMO_SCENARIOS[0].uc);
  const [adoption, setAdoption] = useState<AdoptionInputs>(DEMO_SCENARIOS[0].adoption);
  const top = useRef<HTMLHeadingElement>(null);

  const s = DEMO_SCENARIOS[active];
  const ev = evaluate(uc);
  const call = makeCall(ev, assessAdoption(adoption)).call;
  const changed = uc !== s.uc || adoption !== s.adoption;

  const load = (i: number) => {
    setActive(i); setStep(0);
    setUc(DEMO_SCENARIOS[i].uc); setAdoption(DEMO_SCENARIOS[i].adoption);
  };
  const reset = () => { setUc(s.uc); setAdoption(s.adoption); };
  const go = (i: number) => {
    setStep(i);
    // Next buttons sit at the bottom of long steps; bring the reader back up.
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView?.({ block: "start" });
  };
  const next = (i: number) => (
    <div className="flex justify-end"><button onClick={() => go(i)} style={btn(C.blue, "#fff")}>{STEPS[i].toUpperCase()} →</button></div>
  );

  return (
    <main style={{ background: C.paper, minHeight: "100vh", fontFamily: SANS, color: C.ink }} className="px-4 py-6 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <header className="mb-6">
          <div className="flex justify-between items-start flex-wrap gap-3">
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.01em" }}>AI Use-Case Studio</h1>
              <p className="text-sm mt-1" style={{ color: C.inkSoft }}>
                Follow one AI idea from a messy request to a go/no-go call. Change any answer and watch the call move.
              </p>
            </div>
            <Link href="/" className="text-sm underline">Sign in to score your own</Link>
          </div>
          <p className="text-xs mt-3" style={{ color: C.inkSoft }}>
            The companies and numbers are made up. Nothing you change here is saved or sent.
          </p>
        </header>

        <div className="mb-5" role="group" aria-label="Pick a case">
          <div className="grid sm:grid-cols-3 gap-2">
            {DEMO_SCENARIOS.map((d, i) => (
              <button key={d.id} onClick={() => load(i)} aria-pressed={i === active} className="p-3 text-left cursor-pointer"
                style={{ background: i === active ? C.blueSoft : C.surface, border: `1px solid ${i === active ? C.blue : C.line}` }}>
                <span className="block text-sm font-semibold">{d.tab}</span>
                <span className="block text-xs mt-1" style={{ color: C.inkSoft }}>{d.uc.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Wraps instead of scrolling: at phone width five steps don't fit on one
            line, and a cut-off bar gave no hint that it scrolled (review N6). */}
        <nav className="flex flex-wrap mb-5" style={{ borderBottom: `1px solid ${C.line}` }} aria-label="Steps">
          {STEPS.map((label, i) => (
            <button key={label} onClick={() => go(i)} aria-current={i === step ? "step" : undefined}
              className="px-3 py-2 text-sm whitespace-nowrap cursor-pointer"
              style={{ borderBottom: `2px solid ${i === step ? C.blue : "transparent"}`, color: i === step ? C.blue : C.inkSoft, fontWeight: i === step ? 600 : 400 }}>
              {i + 1}. {label}
            </button>
          ))}
        </nav>

        <div className="flex justify-between items-baseline flex-wrap gap-2 mb-4">
          <h2 ref={top} tabIndex={-1} className="text-lg font-semibold outline-none">{uc.name}</h2>
          <span className="text-xs" style={{ fontFamily: MONO, color: C.inkSoft }}>
            score: {ev.verdict} · call: {call}
            {changed && <button onClick={reset} className="ml-3 underline cursor-pointer">Reset</button>}
          </span>
        </div>

        {step === 0 && (
          <>
            <PanelShell n="1a" title="The ask, as it arrived">
              <blockquote className="text-base leading-relaxed pl-4" style={{ borderLeft: `3px solid ${C.blue}` }}>{s.ask}</blockquote>
              <p className="text-sm mt-3" style={{ color: C.inkSoft }}>{s.from}</p>
              <div className="mt-5">
                <Eyebrow>What it left out</Eyebrow>
                <ul className="ml-5">{s.missing.map((m) => <li key={m} className="text-sm leading-relaxed list-disc">{m}</li>)}</ul>
              </div>
            </PanelShell>
            <PanelShell n="1b" title="The case, after the questions were asked">
              <p className="text-sm mb-4" style={{ color: C.inkSoft }}>In the studio, a practitioner fills this in while talking it through. The tool does not read the message for you.</p>
              <dl>
                <Fact label="Problem">{uc.problem}</Fact>
                <Fact label="What it costs today">{uc.currentCost}</Fact>
                <Fact label="Who is affected">{uc.users}</Fact>
                <Fact label="What a good result looks like">{uc.outcome}</Fact>
                <Fact label="How we'd know it works">{uc.acceptanceBar}</Fact>
              </dl>
            </PanelShell>
            {next(1)}
          </>
        )}

        {step === 1 && (
          <EvaluateStage
            uc={uc} ev={ev} currentId={null} onNext={() => go(2)} nextLabel="PEOPLE CHECK →"
            setScore={(k: DimKey, v) => setUc({ ...uc, scores: { ...uc.scores, [k]: v } })}
            setWeight={(k: DimKey, v) => setUc({ ...uc, weights: { ...uc.weights, [k]: v } })}
            setThreshold={(k, v) => setUc({ ...uc, thresholds: { ...uc.thresholds, [k]: v } })}
          />
        )}

        {step === 2 && (
          <>
            <PeopleCheck ev={ev} adoption={adoption} onChange={setAdoption} n="3" />
            {next(3)}
          </>
        )}

        {step >= 3 && ev.verdict === "PARK" && (
          <>
            <CallCard ev={ev} adoption={adoption} />
            <PanelShell n={String(step + 1)} title="No plan, on purpose">
              <p className="text-sm leading-relaxed mb-3">
                A plan for a parked case would give it momentum it hasn&apos;t earned. The useful output is what has to change first.
              </p>
              <ul className="ml-5">
                {ev.contribs.filter((c) => c.score <= 2).map((c) => (
                  <li key={c.key} className="text-sm leading-relaxed list-disc">{lowScoreLine(c)}</li>
                ))}
              </ul>
            </PanelShell>
          </>
        )}
        {step === 3 && ev.verdict !== "PARK" && (
          <>
            <CallCard ev={ev} adoption={adoption} />
            <DeliveryPlanSection uc={uc} engagement={engagement} n="4" />
            <RiskRegisterSection uc={uc} adoption={adoption} n="4" />
            {next(4)}
          </>
        )}
        {step === 4 && ev.verdict !== "PARK" && (
          <>
            <CallCard ev={ev} adoption={adoption} />
            <AdoptionPlanSection uc={uc} adoption={adoption} n="5" />
          </>
        )}

        <footer className="mt-8 pt-4 text-xs flex justify-between flex-wrap gap-2" style={{ borderTop: `1px solid ${C.line}`, color: C.inkSoft }}>
          <span>Heuristic instrument — outputs are defensible starting points, not guarantees.</span>
          <span>Built by Lab Intelligence</span>
        </footer>
      </div>
    </main>
  );
}
