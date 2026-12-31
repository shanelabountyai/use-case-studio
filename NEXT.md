# NEXT

## 2026-12-30 (scheduled run): pre-deploy fixes from the 2026-12-24 review

- **Built:** six findings fixed on branch `fix/pre-deploy-2026-12-30`, cut from `review/pre-deploy-2026-12-24` at `483c50a` (pull request #6 was still open, so the new pull request is based on that branch and holds until #6 merges). One commit per finding, each with a test that failed first:
  - **S1** the home page's email sign-in is rate-limited, in the same per-IP bucket as `POST /api/auth/signin/*`. Over the limit: "Too many sign-in attempts. Try again later."
  - **S2** a limiter failure on `/s/*` lets the request through and logs one line with no personal data. The 429 is kept.
  - **S3** `/discovery.html` says online intake is closed and no longer submits. `/api/intake` is unchanged.
  - **A3** the amber FLAG label text is the ink colour: 14.73:1 computed, was 3.41:1.
  - **N6** the demo's cost line is reworded, and the step bar wraps on a phone (checked in Chromium at 375px: two rows, all five steps on screen, no sideways scroll on any of the 15 screens).
  - **N10** an owner name containing `$&` or `$1` is inserted as typed.
- **Decided:** D-05. The main calls: Google sign-in from the home page is not capped; email sign-in is refused, not allowed, when the limiter itself is down; the step bar wraps.
- **Reviewed** by a fresh agent that had not seen the work: 0 MUST-FIX, 3 SHOULD-FIX (all three done), the rest notes. Detail is in the pull request.
- **Open (Shane):**
  - CI has not run on these commits. The workflow only runs on pull requests into `main`, and this one is based on the review branch.
  - Confirm the three calls above, or say otherwise.
  - S4 (email sign-in sender) and N1 to N5, N7 to N9 were out of scope and are untouched.
- **Gate:** before, on `483c50a`: `npm install` exit 0; `npx tsc --noEmit` exit 0; `npm test` exit 0, 400 passed, 4 skipped (53 files passed, 3 skipped); `npm run build` exit 0. After: the same four commands exit 0; `npm test` 424 passed, 4 skipped (58 files passed, 3 skipped). The build was given a dummy `DATABASE_URL` and `AUTH_SECRET` for that command only. Integration and e2e were not run locally: they need a Neon branch and secrets that are not in this environment.
- **Not verified:** anything on Vercel; the limiter against a real Postgres (the count is mocked in unit tests); a missing `rate_limit` table specifically (an unreachable database was used instead); email delivery; Google sign-in. Nothing here is deployed.
- **You:**
  1. Merge pull request #6 into `main`.
  2. On the fixes pull request, change the base to `main`, then close and reopen it so CI runs. Merge when it is green.
  3. Follow `docs/DEPLOY-CHECKLIST-2026-12-24.md`: apply migration `0004_rate_limit`, confirm the Production variables, deploy, smoke test.
  4. In the smoke test, also open `/discovery.html` (it should say online intake is closed) and `/demo` on a phone (the step bar should show all five steps).

## 2026-12-24 (scheduled run): pre-deploy review of live → main

- **Verdict:** deploy after two hand steps. No blocking code defect in the 22 commits between the live build (`a2977c5`) and `main` (`2aac0f5`).
- **Built:** `docs/reviews/PRE-DEPLOY-2026-12-24.md` (2 MUST-FIX, 9 SHOULD-FIX, 10 NOTE) and `docs/DEPLOY-CHECKLIST-2026-12-24.md`. Three small fixes, each with a test that failed first: focus ring on text inputs, risk table reachable by keyboard on a phone, doubled full stop in the SOW. `CLAUDE.md` no longer says a push deploys. Decisions in D-04. Branch `review/pre-deploy-2026-12-24`, draft pull request.
- **Left open (Shane), in order:**
  - Apply migration `0004_rate_limit` to production **before** deploying. Without it share links, intake and sign-in posts return 500.
  - Confirm the Production environment variables against the checklist. `AUTH_RESEND_KEY` is now required, and one bad value gives a 500 on every page.
  - Deploy by hand, then run the smoke test in the checklist.
  - Decide on S1 (sign-in limit skips the home page forms), S2 (share links 500 on a database error), S3 (discovery form refuses everything after deploy), S4 (email sign-in sender), A3 (amber label contrast), N1 (markdown export against D-02).
- **Gate:** `npx tsc --noEmit` clean; `npm test` 400 passed, 4 skipped (53 files passed, 3 skipped); `npm run build` succeeded. Integration and e2e were not run locally; CI result is in the pull request.
- **Not verified:** anything on Vercel, the migration against a real database, email delivery, Google sign-in.

## 2026-12-22: people check, go/no-go call, public demo

- **Built:** `src/lib/adoption.ts` (six questions, call, adoption plan), wired into Evaluate, Deliver, the SOW, risk register, markdown and PowerPoint. Public `/demo` with three cases. Script in `docs/DEMO-SCRIPT.md`. Decisions D-02 and D-03.
- **Left open (Shane):**
  - Merge the PR, then deploy by hand (auto-deploy is off in `vercel.json`).
  - Decide whether shared briefs should show the call.
  - `CLAUDE.md` still says a push to main deploys.

## 2026-12-12 (scheduled run): project write-up

- **Built:** `docs/BRIEF.md` ("AI Use-Case Studio in Brief", opens with the At a glance block), `docs/WRITEUP.md` (the technical write-up) and `docs/DECISIONS.md` (a new repo-level log with D-01). They are on branch `docs/writeup-2026-12-11`, cut from `main` at `f7ada68`. Docs only, and every claim cites a file, commit, PR or CI run.
- **Decided:** D-01 covers where the log lives, the file names (the countersign reference returned 403), "client" read as the intended audience, the deploy wording, week three marked "not verified", and branching instead of pushing to main.
- **Found:**
  - The last push CI on `main` (`f7ada68`, run 46727831532) **failed in e2e**. The Playwright web server's `next build` errored in `next/font`, so no spec ran. Build-and-unit and integration passed, and the nightly unit run is green through 2026-12-12.
  - `CLAUDE.md` says a push to main deploys, but `vercel.json` has had auto-deploy off since 2026-09-29.
  - `FINAL-REPORT.md` says M5 was not executed, but commit `1aaef8d` shipped it.
- **Left open (Shane):**
  - Merge the draft PR (production repo). It is docs-only, and auto-deploy is off anyway.
  - Look into the e2e `next/font` failure on `main`.
  - Decide whether to correct the deploy line in `CLAUDE.md`.
  - Confirm which build is live and whether Kickoff is still enabled. Not verified here.
- **Gate:**
  - There is no markdown lint script.
  - This run ran `tsc --noEmit` (clean) and `vitest run` (369 passed, 4 skipped) locally after a fresh `npm install`.
  - The diff is 4 markdown files. CI result is in the PR body.
