# NEXT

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
