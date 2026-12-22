"use client";

import { useId } from "react";
import type { Evaluation } from "@/lib/engine";
import { CHECKS, assessAdoption, makeCall, type AdoptionInputs, type CallName } from "@/lib/adoption";
import { C, MONO } from "../theme";
import { PanelShell, TextIn } from "./atoms";

const callColors = (call: CallName): [string, string] =>
  call === "GO" ? [C.green, C.greenSoft]
  : call === "NO-GO" ? [C.red, C.redSoft]
  : call === "NOT CALLED YET" ? [C.inkSoft, C.surface]
  : [C.amber, C.amberSoft];

const Items = ({ items }: { items: string[] }) => items.length === 0 ? null : (
  <ul className="ml-5 mt-2">{items.map((c) => <li key={c} className="text-sm leading-relaxed list-disc">{c}</li>)}</ul>
);

/** Go/no-go: the engine's verdict plus the people check. It sits beside the
 *  verdict and never replaces it. `live` announces changes to screen readers. */
export function CallCard({ ev, adoption, live }: { ev: Evaluation; adoption: AdoptionInputs; live?: boolean }) {
  const { call, why, blocking, open } = makeCall(ev, assessAdoption(adoption));
  const [fg, bg] = callColors(call);
  return (
    <div className="p-5 mb-5" style={{ background: bg, border: `1px solid ${fg}` }} data-testid="call-card" role={live ? "status" : undefined}>
      <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.1em", color: C.inkSoft }} className="uppercase">Go / no-go</div>
      <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 600, letterSpacing: "0.04em", color: call === "GO WITH CONDITIONS" || call === "HOLD" ? C.ink : fg }}>{call}</div>
      <p className="text-sm mt-1 leading-relaxed">{why}</p>
      <Items items={blocking} />
      {blocking.length > 0 && open.length > 0 && <p className="text-sm font-semibold mt-3">Also open</p>}
      <Items items={open} />
    </div>
  );
}

export function PeopleCheck({ ev, adoption, onChange, n = "02·D" }: {
  ev: Evaluation;
  adoption: AdoptionInputs;
  onChange: (a: AdoptionInputs) => void;
  n?: string;
}) {
  const id = useId();
  return (
    <PanelShell n={n} title="People check">
      <p className="text-sm leading-relaxed mb-4" style={{ color: C.inkSoft }}>
        The score says whether the use case is worth building. These six questions ask whether people will use it.
        They never change the score. The weakest answer on owner, managers or time holds the project. So do middling answers on all three.
      </p>
      <CallCard ev={ev} adoption={adoption} live />
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-5">
        {CHECKS.map((q) => (
          <fieldset key={q.key} className="min-w-0">
            <legend className="text-sm font-semibold mb-1">{q.question}</legend>
            {q.options.map((o) => (
              <label key={o.value} className="flex gap-2 items-start text-sm py-1 cursor-pointer">
                <input
                  type="radio" className="mt-1" name={`${id}-${q.key}`} value={o.value}
                  checked={adoption[q.key] === o.value}
                  onChange={() => onChange({ ...adoption, [q.key]: o.value })}
                />
                <span>{o.label}</span>
              </label>
            ))}
            {q.key === "owner" && adoption.owner === "strong" && (
              <TextIn
                aria-label="Owner's name or role" placeholder="Name or role, e.g. Head of Support"
                maxLength={200} value={adoption.ownerName}
                onChange={(e) => onChange({ ...adoption, ownerName: e.target.value })}
              />
            )}
          </fieldset>
        ))}
      </div>
    </PanelShell>
  );
}
