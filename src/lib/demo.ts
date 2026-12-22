import type { UseCase } from "./engine";
import { EXAMPLES } from "./examples";
import { blankAdoption, type AdoptionInputs } from "./adoption";

/* Seed data for the public /demo. Every company, person and figure is made up.
   The scored cases are the studio's own worked examples, so the demo and the
   product can't drift apart. The "ask" is the kind of message a case starts
   from; a person turned it into the case, and the page says so. */

export interface DemoScenario {
  id: string;
  tab: string;
  from: string;
  ask: string;
  /** What the message left out, and had to be asked for. */
  missing: string[];
  uc: UseCase;
  adoption: AdoptionInputs;
}

const example = (name: string): UseCase => {
  const uc = EXAMPLES.find((e) => e.name === name);
  if (!uc) throw new Error(`demo: no example named "${name}"`);
  return uc;
};

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "localization",
    tab: "Scores well, nobody owns it",
    from: "VP Marketing, consumer products company",
    ask: "We got burned again. The German page went live with the old product name and half a headline still in English. Can AI just check all the translations before they go out? The regional managers are supposed to catch this but they're slammed. Would love something before the spring launch.",
    missing: [
      "What a good result looks like, as a number",
      "Whether past corrections were kept, so there is something to test against",
      "Who would run it once it works",
    ],
    uc: example("Marketing localization QA"),
    adoption: {
      ...blankAdoption(),
      owner: "weak", managers: "partial", time: "weak", workflow: "partial", measure: "partial", history: "strong",
    },
  },
  {
    id: "policy",
    tab: "Ready to go",
    from: "HR Director, 900-person services firm",
    ask: "My team answers the same twenty questions all day. PTO, expenses, parental leave. It's all in the handbook but nobody reads the handbook. Could we have a bot that answers from our actual policies? It can't make things up, that would be worse than the emails.",
    missing: [
      "How many hours the repeat questions really take",
      "Which documents are current and which are out of date",
      "What the assistant must never show",
    ],
    uc: example("Internal policy & knowledge assistant"),
    adoption: {
      owner: "strong", managers: "strong", time: "strong", workflow: "strong", measure: "strong", history: "strong",
      ownerName: "HR Operations Manager",
    },
  },
  {
    id: "warehouse",
    tab: "Not worth building yet",
    from: "Chief of Staff, software company",
    ask: "The exec team wants to type questions into a box and get numbers back. No more waiting two weeks for analytics. Everyone at the offsite loved it. Can we have it by the board meeting?",
    missing: [
      "Which of three revenue definitions is the right one",
      "Whether there is a budget",
      "Who checks a number before it reaches the board",
    ],
    uc: example("Executive natural-language warehouse queries"),
    adoption: {
      ...blankAdoption(),
      owner: "partial", managers: "partial", time: "weak", workflow: "weak", measure: "weak", history: "strong",
    },
  },
];
