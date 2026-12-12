# AI Use-Case Studio: technical write-up

*Written 2026-12-12 by a scheduled run, for `main` at `f7ada68`. This is a Lab Intelligence build with no clients. The sample packages use fictional names (`docs/samples/README.md`). The tool's outputs are decision support, not a validated design (`docs/build-kickoff/PRD.md`, Guardrails). Every claim cites a file, commit or PR. Anything this run could not check is marked "not verified".*

## 1. Shape of the system

| Layer | Where | Rule |
|---|---|---|
| Scoring engine | `src/lib/engine.ts` | Pure functions: seven weighted dimensions, tunable thresholds, verdicts, flags, recommendations, CSV, Obsidian note and prompt. Its output is pinned by `engine.test.ts` to composite 77 / BUILD / Quick win (`CLAUDE.md`). |
| Delivery kit | `src/lib/deliverykit.ts`, `deck.ts`, `deck-pptx.ts` | Pure builders that reuse `evaluate()`: discovery guide, portfolio, SOW, CPMAI-aligned plan and risk register. `deck.ts` maps them into a slide model, and `deck-pptx.ts` renders it with `pptxgenjs`. |
| Intake | `src/lib/intake.ts`, `src/app/api/intake/` | A pure mapping from the public discovery form to a draft at the Capture stage. Scores are left for the practitioner. |
| Build Kickoff | `src/lib/kickoff/` (`contracts.ts`, `grounding.ts`, `precheck.ts`, `claude.ts`, `provider.ts`, `worker.ts`, `limits.ts`, `invariants.ts`, `judge.ts`, `packaging.ts`, `export.ts`) | Zod contracts between stages, a deterministic grounding serializer and a provider boundary with stubs. Live stages run only when `KICKOFF_ENABLED` and `ANTHROPIC_API_KEY` are both set (`docs/build-kickoff/DECISIONS.md`). |
| API | `src/app/api/` (`use-cases`, `share-links`, `kickoff`, `intake`, `auth`) | Every read and write is scoped `WHERE id = ? AND user_id = ?`. The server recomputes the verdict. Malformed ids return 404, not 500 (`README.md`; PR #2). |
| UI | `src/app/studio/components/` (`CaptureStage`, `EvaluateStage`, `RecommendStage`, `ExportStage`, `LibraryStage`, `DeliverStage`, `KickoffPanel`, `PlanView`, `ShowcaseBrief`, `Matrix`), `src/app/s/[token]/` | A port of `reference/ai-use-case-studio.jsx`, which is the design source of truth. |
| Data | `src/db/schema.ts`, `drizzle/0000`–`0004` | Auth.js tables plus `use_case`, `share_link`, `build_kickoff_plan`, `kickoff_feedback` and `rate_limit`. `payload` (jsonb) is the source of truth. The verdict, composite and quadrant columns are denormalized for lists and recomputed on every write (`README.md`). |

Stack: Next.js 15 App Router, Auth.js v5 (Google plus a Resend magic link), Neon Postgres with Drizzle, Vitest and Playwright, on Vercel. The dev and start port is 5700 (`package.json`; PR #3, K14).

## 2. The hard problems and how they were solved

### 2.1 One source of truth for the score

The UI may import engine functions but may not fork them. Any suspected engine bug needs a failing test before the behavior changes (`FABLE-BRIEF.md`, rule 1). The client's verdict is never trusted: the API routes recompute it from the payload on every write (`README.md`). The same rule carries into Kickoff. `POST /api/kickoff` re-derives the verdict server-side before anything is queued (`docs/build-kickoff/STARTER.md`; `src/lib/kickoff/verdict.test.ts`).

### 2.2 A multi-minute LLM job on serverless

A run is at least two model calls lasting minutes, which a synchronous Vercel function cannot hold (`docs/build-kickoff/PRD.md`, "Execution Architecture"). The decision (BK-S2, 2026-07-24) was that the `build_kickoff_plan` row *is* the job. A Vercel Cron worker claims it with a lease, reclaims dead leases, and fails a job after 3 attempts. The design note proposed `FOR UPDATE SKIP LOCKED`. The shipped `claimNextJob` does a compare-and-swap instead: it selects the oldest claimable row, then runs an update guarded on "still claimable", so a worker that loses the race matches 0 rows (`src/lib/kickoff/worker.ts`). Status is polled, not pushed. On Pro, a single worker invocation runs the whole pipeline (`maxDuration = 300`). The planner alone measured 121 s against Hobby's 60 s cap, so Hobby was ruled out for live runs (`docs/build-kickoff/DECISIONS.md`). Later the worker was changed to start on enqueue, with the cron as a backstop (`c2f89f5`). The cron was then cut to daily so Neon can suspend (`a2977c5`).

### 2.3 Keeping the critic independent

Call 1, the planner, plays the five specialist lanes and the integrator in one structured pass. Call 2, the critic, sees only the plan and the grounding, never the planner's messages (`docs/build-kickoff/PRD.md`). Both calls validate structured output against the `contracts.ts` Zod schemas and retry once on a schema miss (`docs/build-kickoff/DECISIONS.md`, 2026-07-31). Provenance records the model that actually ran (`322868b`) and the roster version, which is now `bk-3-claude` (`src/lib/kickoff/provider.ts`).

### 2.4 Making the fabrication gate falsifiable

The first "gate 5/5 PASS" counted any non-clean critic verdict as a catch, so a critic that said SHIP WITH FIXES to everything scored 100%. That result was disregarded. Scoring now requires the critic to *name* the planted text, and a clean control plan must not be condemned. Two harness defects were also fixed: a planted plan that was byte-identical to the control, and RAG prose hard-coded into a classification control. Under the strict scoring, policy-lookup passed with 4 of 4 named and invoice-classify with 5 of 5 (`docs/build-kickoff/DECISIONS.md`, 2026-08-03; `93350eb`, `68ee639`).

### 2.5 Invariants that do not punish honest prose

There are seven structural invariants (`src/lib/kickoff/invariants.ts`): `acceptance-bar-spine`, `eval-vocabulary`, `eval-asset-owned`, `no-guarantees`, `no-unlabeled-metrics`, `architecture-family-match` and `critic-verdict-wellformed`. `no-guarantees` failed a correctly hedged live plan because it flagged ordinary verbs such as "enforced". It became a two-tier check: hard overclaims stay standalone, and the softer verbs need an absolute quantifier after them (`docs/build-kickoff/DECISIONS.md`, 2026-08-04; `f08683a`, `d1227dc`).

### 2.6 Bounded spend

Per run: a 60k-token cap and a 280 s timeout, raised from 120 s after the measured run. Per user: concurrency 1 and 20 runs a day. There is a global flag and a kill switch, and a thin case gets a 422 before any spend (`docs/build-kickoff/DECISIONS.md`; `TICKETS.md` BK-6; `precheck.ts`). Two measured runs on `claude-opus-5` cost about $0.44 (invoice-classify, REFINE) and about $0.37 (policy-lookup, BUILD) (`docs/build-kickoff/DECISIONS.md`).

### 2.7 Nothing unreviewed leaves

A plan is a draft until it is approved. The `export.md`, `package.md` and `prds.md` routes require approval (`docs/build-kickoff/PRD.md`, Goal 6; `src/app/api/kickoff/[jobId]/`; `docs/samples/README.md`). The SOW leads with a not-legal-advice disclaimer, and the delivery plan carries a CPMAI independence note (`FINAL-REPORT.md`).

## 3. Testing and gates

| Gate | Result | Source |
|---|---|---|
| Unit suite (this run, 2026-12-12, `f7ada68`, fresh `npm install`, dummy `DATABASE_URL` as in CI) | 369 passed, 4 skipped; 50 files plus 3 skipped | local run |
| `tsc --noEmit` (this run) | clean | local run |
| Engine pin | composite 77 / BUILD / Quick win | `src/lib/engine.test.ts` |
| Integration (real Postgres, a disposable Neon branch per run) | cross-user isolation, onboarding, rate limits; passed in CI on `f7ada68` | `integration/`; run 46727831532 |
| e2e (Playwright) | `acceptance-journey`, `share-link`, `deliver-export`; **failed** on `f7ada68`: `next/font` error during the web-server build, so no spec ran | `e2e/`; run 46727831532 |
| Previous push CI | `5ab9e8f`: success (2026-12-01) | run 46706733093 |
| Nightly (unit suite plus offline eval, no model calls) | success on `f7ada68` every day from 2026-12-04 to 2026-12-12 | `nightly.yml`; Actions |
| Live gates (`gate.live.test.ts`, `runsuccess.live.test.ts`) | manual only; paid key and `BK_LIVE=1` | `docs/CI-CLAUDE.md`; `WHEN-READY-TO-UPGRADE.md` |
| PR review | headless Claude Code, advisory only, read-only tools | `claude-review.yml`; `docs/CI-CLAUDE.md` |

`package-lock.json` is gitignored, so CI and the nightly resolve dependencies fresh each time. A dependency release can turn a run red without any change in the repo (`FINAL-REPORT.md`; `docs/CI-CLAUDE.md`). This run did **not verify** whether that explains the `next/font` failure.

## 4. What broke, and what it taught

- **A gate that could not fail** (2.4) and **an invariant that fired on honest prose** (2.5). Both were found by running the live pipeline and reading the output, not by the unit tests.
- **Prod and local are different Neon databases.** Prod sat on migration `0000` while local was at `0003`, and the worker returned 500 on the missing table until prod was migrated (`WHEN-READY-TO-UPGRADE.md`; `ae87462`).
- **The Hobby 60 s cap** would have killed every live run mid-planner. Pro became a go-live requirement (`7a49c85`).
- **A shell API key shadowed `.env`** and returned 401s. The live-gate commands start with `env -u ANTHROPIC_API_KEY` (`docs/build-kickoff/DECISIONS.md`).
- **API credit ran out** during the run-success sampler (`ee02f68`). The sampler was later cut to 4 runs (`18ba261`).
- **Malformed ids caused 500s** because Postgres rejected the uuid cast. They now return 404 (PR #2).

## 5. Limits and not verified

- **Small evidence base.** The fabrication gate passed on two corpus cases. The 95% or better run-success criterion and the LLM judge's validation against 10 or more human ratings are not recorded as done (`docs/build-kickoff/DECISIONS.md`, "Remaining P0").
- **Real OAuth is not exercised by e2e.** A database-session helper stands in for it (`FINAL-REPORT.md`).
- **Lighthouse accessibility** (target of 90 or more) was never measured (`FINAL-REPORT.md`).
- **The sample Kickoff plans are not wired in.** `src/lib/kickoff/sample-plans.ts` is imported nowhere (`KICKOFF-SAMPLE-PLANS-HANDOFF.md`).
- **Stale docs.** `FINAL-REPORT.md` says M5 was not executed, but `1aaef8d` shipped M5 polish. `CLAUDE.md` says a push to main deploys, but `vercel.json` has had auto-deploy off since 2026-09-29.
- **Not verified in this run:** which build production serves and whether Kickoff is still enabled there; current Vercel plan and spend; the cause of the e2e failure on `main`; whether the Resend sender domain has moved off `onboarding@resend.dev`; whether `CLAUDE_CODE_OAUTH_TOKEN` is set, which decides whether reviews actually run.

## 6. Sources

`CLAUDE.md` · `README.md` · `PLAN.md` · `FINAL-REPORT.md` · `FABLE-BRIEF.md` · `FABLE-BRIEF-DELIVERY-KIT.md` · `RUN-WITH-FABLE.md` · `SETUP.md` · `WHEN-READY-TO-UPGRADE.md` · `docs/CI-CLAUDE.md` · `docs/build-kickoff/` (`PRD.md`, `TICKETS.md`, `DECISIONS.md`, `STARTER.md`, `KICKOFF-SAMPLE-PLANS-HANDOFF.md`) · `docs/samples/README.md` · `vercel.json` · `.github/workflows/` (`ci.yml`, `nightly.yml`, `claude-review.yml`) · PRs #1–#3 · Actions runs 46727831532, 46706733093.
