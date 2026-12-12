# AI Use-Case Studio in Brief

*Project write-up, 2026-12-11 (written 2026-12-12 by a scheduled run) for `main` at `f7ada68`. This is a Lab Intelligence build, not a client engagement: Lab Intelligence has no clients, and every "client" in this repo is the intended audience or a fictional placeholder (`docs/samples/README.md`). Every claim cites the file, commit or pull request it rests on. Anything this run could not check says "not verified".*

## At a glance

| Question | Answer |
|---|---|
| **Who it's for** | A practitioner who has to decide whether an AI use case should be built, and who needs the architecture, data, test and delivery plan to back that call up. The intended reader of the output is the organization that would commission the build, through a read-only share link (`FABLE-BRIEF.md`, Role; `README.md`). The repo records no users, customers or usage data. |
| **What was decided** | The scoring engine is pure functions, and its output is pinned by tests to the reference artifact: composite 77, BUILD, Quick win for the policy-assistant example (`src/lib/engine.test.ts`; `CLAUDE.md`). The server computes the verdict and never trusts the client's (`CLAUDE.md`; `README.md`). The stack is Next.js, Neon Postgres, Drizzle, Auth.js v5 and Vercel, listed under "don't relitigate" (`FABLE-BRIEF.md`). Build Kickoff is an async job with two model calls, a planner and then an *independent* critic, and every plan is a draft until someone approves it (`docs/build-kickoff/PRD.md`; BK-S1 and BK-S2 in `docs/build-kickoff/DECISIONS.md`). Kickoff has hard caps: 60k tokens a run, a 280 s timeout, 20 runs per user per day, and a kill switch (`docs/build-kickoff/DECISIONS.md`). |
| **What was left out** | Teams and orgs, payments, comments, version history, Sheets or Notion sync, a PDF service and an admin panel (`FABLE-BRIEF.md`, Non-goals). Also left out: `.docx` export (`FINAL-REPORT.md`); executing the build, per-agent web research and full plans for PARK cases (`docs/build-kickoff/PRD.md`, Non-goals); and automated end-to-end tests of the real Google OAuth flow (`FINAL-REPORT.md`, "BLOCKED"). |
| **The complete journey** | Sign in with Google or a magic link. Capture a case, or start from a draft that came through the public discovery intake form (`src/lib/intake.ts`). Score seven dimensions in Evaluate. Read the verdict and four recommendation panels in Recommend. Save to the library, which groups cases by verdict and adds a portfolio rollup. Share a read-only brief and revoke it later. In Deliver, fill engagement inputs and get a discovery guide, SOW, CPMAI-aligned delivery plan and risk register, exported as markdown, print or a PowerPoint deck (`src/lib/deck.ts`). For a BUILD or REFINE case, run Build Kickoff, read the plan and the critic's audit, approve it, and download the package (`FINAL-REPORT.md`; `docs/samples/README.md`; `src/app/studio/components/`). |
| **Why someone comes back in week three** | Not designed for, not verified. The product's own reasons to return are the next case in the library, the portfolio's quick-wins-first sequencing across saved cases, and new intake submissions, which trigger an email to the practitioner (`src/lib/deliverykit.ts`; commit `6f96c43`). No usage data exists, and the kickoff cron was cut to daily on 2026-09-26 because the feature was "not in active use" (`WHEN-READY-TO-UPGRADE.md`). |
| **Design** | Ported from the original Claude artifact, which stays the design source of truth (`reference/ai-use-case-studio.jsx`; `CLAUDE.md`). It uses a paper, ink and blueprint-blue palette and IBM Plex Sans and Mono, and lays the work out as a worksheet in stages with an SVG impact-by-effort matrix, verdict cards and flags (`FABLE-BRIEF.md`, rule 2; `src/app/layout.tsx`). The footer line "Heuristic instrument — outputs are defensible starting points, not guarantees." appears in the studio and on shared briefs, and tests check for it (`StudioApp.tsx`, `ShowcaseBrief.tsx`, `src/app/s/[token]/page.test.tsx`). The M5 polish commit added focus rings, an empty state and skeleton for the library, and mobile fixes (`1aaef8d`). The Lighthouse accessibility target of 90 or more was never measured (`FINAL-REPORT.md`). |

## What it is

AI Use-Case Studio takes a raw idea for an AI use case to a defensible **build / refine / park** decision. It also produces the architecture, workflow, data plan and test plan behind that decision (`README.md`). It began as a single-file Claude artifact. This repo is the multi-user web app built from it: private libraries, share links, a delivery kit, and Build Kickoff, an LLM pipeline that turns a verified case into an implementation plan with an independent critic's audit attached.

Its outputs are decision support, not a validated design. The framework references (CRISP-DM, NIST AI RMF 1.0, TRL/DRL, Impact×Effort, CPMAI) are used as documented, and the tool is independent of the CPMAI trademark owner (`FINAL-REPORT.md`, footer).

## The problem it models

From the Build Kickoff PRD: the studio ends at a decision plus a plan skeleton. Turning that into a concrete plan a builder can start from is manual, repeated for every case and inconsistent in rigor (`docs/build-kickoff/PRD.md`, Problem Statement). The core studio addresses the step before that: scoring a use case the same way every time, with tunable weights and thresholds and flags shown plainly, rather than by gut feel (`FABLE-BRIEF.md`).

## What was built

| Stage | What | Where it is recorded |
|---|---|---|
| v1 (M0–M4) | Auth (Google plus a Resend magic link), the UI port in four stages plus the Showcase brief, Zod validation, share links with owner-scoped create and revoke, the library, exports, integration tests against real Postgres, Playwright e2e, CI | `FINAL-REPORT.md`, milestone table |
| Delivery Kit (DK-1–DK-5) | The Deliver stage: discovery guide, SOW with a not-legal-advice disclaimer, CPMAI-aligned delivery plan, risk register, portfolio view, markdown export | `FINAL-REPORT.md`; `src/lib/deliverykit.ts` |
| M5 polish | Focus rings, library skeleton and empty state, mobile fixes, intake badge | commit `1aaef8d` (2026-07-23), after `FINAL-REPORT.md`, which still says "not executed" |
| Intake | Public discovery form that maps to a draft at the Capture stage, with scores left for the practitioner, plus a best-effort email to the practitioner | `src/lib/intake.ts`; `6f96c43` |
| Build Kickoff (BK-0–BK-7) | Async job, planner plus independent critic on the Claude API, draft-then-approve gate, caps and kill switch, eval harness with a planted-fabrication gate | `docs/build-kickoff/DECISIONS.md`; `TICKETS.md`; commits `fdb584d`…`ee02f68` |
| Hardening | Security headers, fail-closed intake key, constant-time secret compares, a zod env schema, shared rate limits, a guard against cloud DBs in tests, 404 instead of 500 on malformed ids | PRs #2 and #3 |
| CI | Advisory headless Claude review on PRs, plus a nightly run of the unit suite and the offline eval | PR #1; `docs/CI-CLAUDE.md` |

**What the numbers mean.** `FINAL-REPORT.md` recorded 93 unit tests in 16 files, 5 integration tests and 3 Playwright specs at v1. `docs/build-kickoff/DECISIONS.md` later recorded 224 and then 242 tests during Build Kickoff. Those are counts from the time they were written. On 2026-12-12 this run ran the unit suite on `f7ada68` after a fresh `npm install` (there is no lockfile), with the dummy `DATABASE_URL` that CI uses: 369 passed and 4 skipped, in 50 files plus 3 skipped. `tsc --noEmit` was clean. It did not run the integration or e2e suites, which need a database. The fabrication gate's PASS means the critic named every planted fabrication on two corpus cases and left a clean control alone. That is two cases, not a measured catch rate, and the launch criterion of 95% or better run success needs repeated runs that the log does not record as done (`docs/build-kickoff/DECISIONS.md`).

## The decisions that shaped it

- **Grounding plus an independent critic.** Every planner prompt is grounded in the engine's per-case output. The critic gets only the plan and the grounding, never the planner's reasoning, so its audit stays adversarial (`docs/build-kickoff/PRD.md`, Background; Execution Architecture).
- **Two calls, not seven.** In the PRD's estimate the two-call topology costs about a fifth as much as a seven-call fan-out and keeps the critic independent. Fan-out was demoted to a P2 experiment (`docs/build-kickoff/PRD.md`, changelog item 2).
- **A gate that can fail.** An early "5/5 PASS" was scored by logic that could not fail. It was disregarded, and scoring now requires the critic to name the planted text, with a clean-plan control (`docs/build-kickoff/DECISIONS.md`, 2026-08-03).
- **A critic verdict that means something.** Under `bk-1-claude` every run read SHIP WITH FIXES. After the rubric fix (`bk-2-claude`), the three samples read NEEDS REWORK, SHIP WITH FIXES and SHIP WITH FIXES (`docs/samples/README.md`; `7054297`). The current roster is `bk-3-claude` (`src/lib/kickoff/provider.ts`).
- **Cost over continuity once usage fell.** The cron went to daily so Neon can suspend (2026-09-26), and Vercel auto-deploy was turned off (2026-09-29) because build minutes were over 98% of the account's Vercel usage (`WHEN-READY-TO-UPGRADE.md`; `a2977c5`, `8cb6285`).

## Status

- **Deployment:** the repo documents https://use-case-studio.vercel.app as the deployed URL (`FINAL-REPORT.md`; the repository homepage field). Since 2026-09-29, `vercel.json` has `git.deploymentEnabled: false`, so a push to `main` no longer deploys; deploys are manual (`WHEN-READY-TO-UPGRADE.md`). `CLAUDE.md` still says Vercel deploys on push to main, so the two disagree. Which build production serves today, and whether Build Kickoff is still switched on there, are **not verified** (no Vercel access from a scheduled run).
- **CI on `main`:** the last push run, on `f7ada68` (run 46727831532, 2026-12-01), **failed in e2e**. Build-and-unit and integration passed. The e2e web server's `next build` failed in `next/font` ("Cannot read properties of null"), so no spec ran. The previous push run, on `5ab9e8f`, passed. The nightly unit run has passed on `f7ada68` every day from 2026-12-04 to 2026-12-12. The cause of the e2e failure is **not verified**.
- **Cost:** Build Kickoff measured about $0.37 to $0.44 per plan on `claude-opus-5` (two measured runs), plus Vercel Pro at about $20 a month while it was live (`docs/build-kickoff/DECISIONS.md`; `WHEN-READY-TO-UPGRADE.md`). The current plan and spend are **not verified**.

## What is next (from the repo, not new proposals)

- Find out why the e2e job failed on `main` at `f7ada68` (`next/font` during the Playwright web-server build).
- Validate the LLM judge against 10 or more human-rated plans before relying on it (`docs/build-kickoff/DECISIONS.md`, "Remaining P0"; `WHEN-READY-TO-UPGRADE.md`, Optional QA).
- Decide whether to wire in the seven sample Kickoff plans (`docs/build-kickoff/KICKOFF-SAMPLE-PLANS-HANDOFF.md`, "What's NOT done").
- Earlier follow-ups: move magic-link email off `onboarding@resend.dev`, measure Lighthouse accessibility, and commit a lockfile (`FINAL-REPORT.md`, Known gaps).

Technical detail: `docs/WRITEUP.md`. Decisions made by this run: `docs/DECISIONS.md` (D-01).
