# NEXT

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
