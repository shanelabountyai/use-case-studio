# Decisions — AI Use-Case Studio

Repo-level decision log. Each entry records the problem, the options, the decision, and who can change it. Build Kickoff's engineering record (spikes BK-S1 and BK-S2, measured runs, the go-live checklist) stays in `docs/build-kickoff/DECISIONS.md`. That log is unnumbered, and nothing in it is restated here.

## D-01 — Project write-up: where it lives, the format, and the calls made unattended (2026-12-12)

This came from a scheduled run ("Re-run the missing project write-ups… batch B"). No one was available to ask, so these are defaults, taken and recorded here. Shane can change any of them.

- **Decision log location.** The task said to record calls in "DECISIONS.md or docs/<project>/DECISIONS.md, next number". The repo has no root `DECISIONS.md`. The only existing log is `docs/build-kickoff/DECISIONS.md`, which is unnumbered and covers only that feature's spikes. Options: (a) append to it, (b) start a repo-level log, (c) record nothing. **Chose (b):** this file, starting at D-01, so feature engineering notes and repo-level calls stay separate. To merge the two logs, move this entry and delete this file.
- **Format reference not readable.** The task named countersign PR #16 and speed-to-lead PR #3 as the format to copy. Both returned HTTP 403 because those repositories are not attached to this run. The files follow this portfolio's batch-A write-ups instead (ledgerleave PR #13, quorum PR #12, housefile PR #17): `docs/BRIEF.md` is the non-technical brief and opens with the "At a glance" block, and `docs/WRITEUP.md` is the technical write-up. Rename them if countersign's layout differs.
- **No clients.** The repo calls its output "client-facing" (`FABLE-BRIEF.md`, `docs/build-kickoff/PRD.md`). Lab Intelligence has no clients, so the write-up treats "client" as the intended audience and notes that the sample names are fictional (`docs/samples/README.md`).
- **Deployment wording.** `FINAL-REPORT.md` and the repository homepage name https://use-case-studio.vercel.app. Since 2026-09-29, `vercel.json` has had auto-deploy off (`WHEN-READY-TO-UPGRADE.md`), while `CLAUDE.md` still says a push to main deploys. The write-up names the documented URL, describes the conflict, and marks which build is live, and whether Kickoff is enabled there, as not verified. `CLAUDE.md` was not edited: this run is docs-only by mandate, and that file is Shane's to change.
- **Week three** is answered "not designed for, not verified". No usage data exists, and the kickoff cron was cut to daily because the feature was not in active use.
- **Branch, not main.** `CLAUDE.md` lets Claude Code push to `main` and says docs need no branch. The scheduled task's hard rules override that for this run: branch `docs/writeup-2026-12-11`, open a draft PR, and Shane merges (production repo).
- **Model-fit check skipped.** Shane's standing preference asks for a model pick before multi-step work. An unattended run cannot ask, so it ran on the session's configured model (Opus 5.5). It is docs only, and no scoring, prompt, roster or invariant changed.
- **`NEXT.md` created.** The repo had none, and the task requires a dated hand-off entry. `README.md`, `FINAL-REPORT.md` and `CLAUDE.md` are untouched, even where they are stale (M5 status, deploy-on-push). Their staleness is recorded in `docs/WRITEUP.md` §5.

## D-02 — People check, go/no-go call and adoption plan (2026-12-22)

**Problem.** A case could score BUILD with no owner, no manager support and no time for anyone to use it. Adoption appeared only as one generic risk row and three discovery questions.

- **Beside the score, not inside it.** Options: (a) an eighth scoring dimension, (b) cap the verdict, (c) a separate check that combines with the verdict into a call. **Chose (c).** The pinned 77 / BUILD reference case and every saved verdict stay as they are, and a strong business case can't average away a missing owner.
- **The rules.** The weakest answer on owner, managers or time gives HOLD, and so do middling answers on all three. Any other answer short of the best is a condition to close before the pilot, and so is an owner with no name or any warning flag the engine raised. An open question is never read as a yes. REFINE is always HOLD and PARK is always NO-GO. `adoption.test.ts` checks these over all 4,096 answer sets. They are judgment rules, not research findings.
- **Storage.** Answers ride on the case payload as `adoption`, the same way `engagement` does. No migration. Unknown values read back as unanswered.
- **Exports.** The SOW, risk register, deck and markdown change only once the check has been answered.
- **Shared briefs.** `/s/[token]` does not show the people check. It names internal gaps, and `toPublicBrief()` drops it by default.
- **No usage target.** The plan says who sets the number. It doesn't invent one.

Shane can change any of these.

- **Engine wording changed, scoring not.** `verdictWhy` could name the same dimension as both a strength and the weakest, and told a held case to "proceed". Both sentences were fixed. Scores, verdicts and thresholds are untouched.
- **Reviewed by Fable** before the PR. Its ten findings are fixed. One was a judgment call Shane made the same day: middling answers on owner, managers and time together give HOLD, because nobody has committed. The cost is that fewer cases reach a go.

## D-03 — Public demo at `/demo` (2026-12-22)

- **No sign-in, no database, no model call.** The page is static and runs the real engine and components in the browser, so the demo can't drift from the product, costs nothing to run and can't fail on a cold database.
- **Cases** are the studio's own worked examples plus a made-up "ask" for each.
- **Fonts are bundled** (IBM Plex, SIL OFL, `src/app/fonts/`). `next build` used to download them from Google. The last push CI on `main` failed in `next/font`, which this would explain, but that cause was not confirmed.

## D-04 — Pre-deploy review of the gap between live and main: calls made unattended (2026-12-24)

This came from a scheduled run. No one was available to ask, so these are defaults, taken and recorded here. Shane can change any of them. The review is `docs/reviews/PRE-DEPLOY-2026-12-24.md` and the hand steps are `docs/DEPLOY-CHECKLIST-2026-12-24.md`.

- **Repo setup.** The task said to attach the repo with `add_repo`. That tool was not offered in this session. The repo was already attached and cloned, so the run used that checkout, fetched full history, and confirmed `main` at `2aac0f5` and the live commit `a2977c5` before reading anything.
- **Model-fit check skipped.** Same reason as D-01: an unattended run cannot wait for a pick. It ran on the session's configured model (`claude-fable-5-2`; the serving model can differ).
- **Hand steps counted as MUST-FIX.** The two things that would break production (migration order, environment values) need no code change and could not be fixed from a branch. They are still labelled MUST-FIX, because deploying without them causes an outage, and they are counted as "left for Shane".
- **What was fixed, and why these.** Three small defects, each with a test that failed first: the missing focus ring on text inputs (A1), the risk table a keyboard could not reach on a phone (A2), and the doubled full stop in the SOW (C3). None touches the migration, auth, middleware, scoring or the call rules.
- **The SOW fix is client-facing text.** `CLAUDE.md` says to branch for that, and this is on a branch. It changes punctuation only, and no plan generation, so there was nothing to verify with `BK_LIVE=1`.
- **The amber label contrast (A3) was not fixed.** It is small, but the palette is copied verbatim from the reference artifact, which `CLAUDE.md` names as the design source of truth. Changing a token is Shane's call; the review carries a patch.
- **Auth and middleware findings were left alone** (S1, S2, S4), as the task required. Each has a proposed patch that was not applied and not run.
- **`CLAUDE.md`.** The deploy line was corrected as asked. One more sentence in the branch rule said "a push deploys"; it was reworded so the file does not contradict itself. Nothing else in the file changed.
- **D-02 against the markdown export (N1).** D-02 says exports change only once the people check is answered, and the markdown export adds a section either way. A test pins the current behaviour, so it was recorded as a finding and not changed.
- **Local probes.** The production build was started locally with a dummy `DATABASE_URL` that points at nothing, to see what a missing table or a bad variable does. No real database, no Vercel, no email and no model call was touched. The servers were stopped afterwards.
- **Integration and e2e were not run locally.** They need a Neon branch and secrets that are not in this environment. CI on the pull request is the gate.

## D-05 — Pre-deploy fixes: calls made unattended (2026-12-30)

This came from a scheduled run that applied the review fixes Shane approved on 2026-12-30 (S1, S2, S3, A3, N6, N10 from `docs/reviews/PRE-DEPLOY-2026-12-24.md`). No one was available to ask, so these are defaults, taken and recorded here. Shane can change any of them. Branch `fix/pre-deploy-2026-12-30`, cut from `review/pre-deploy-2026-12-24` at `483c50a` because pull request #6 was still open.

- **Repo setup.** Same as D-04: `add_repo` was not offered in this session. The repo was already attached and cloned, so the run fetched every branch into that checkout and confirmed `main` at `2aac0f5` and the review branch at `483c50a` before changing anything. `npm ci` cannot run here (no lockfile is committed), so the gate used `npm install`, as CI does.
- **Model-fit check skipped.** Same reason as D-01 and D-04. It ran on the session's configured model (`claude-fable-5-2`; the serving model can differ).
- **S1: Google sign-in is not rate-limited from the home page.** The route handler caps every `POST /api/auth/signin/*`, Google included. The home page's Google action was left uncapped: starting Google sign-in sends no email and writes nothing, and counting it would spend the 10-per-15-minutes email allowance of everyone behind the same address (N4). Options: (a) leave it uncapped, (b) count it in the same bucket to match the route handler, (c) give it a bucket of its own. **Chose (a)**, the smaller change.
- **S1: the two sign-in paths share one bucket.** The home page's email action and `POST /api/auth/signin/*` both count against `signin:<ip>`, so there is one allowance, not two.
- **S1: the actions moved to their own file.** `src/app/sign-in-actions.ts`, so they can be tested. `src/auth.ts`, the providers, callbacks and session handling are untouched. `clientIp()` in `rate-limit.ts` had its parameter type widened so the action can reuse it; its behaviour is the same.
- **S1: when the limiter itself fails, email sign-in is refused.** The first version let the error through, as the review's patch would have. The independent reviewer showed that gave a 500 and put the client IP in the server log (Drizzle's error message carries the query parameters). It now logs a fixed line with the error class only, sends no email, and shows "Email sign-in is unavailable right now. Try again later." It fails closed because this path sends email; the share-link path fails open because it does not. A side effect: home-page email sign-in now needs the `rate_limit` table, which the review's M1 said it did not. The checklist's migrate-first order already covers it, and step 1 of the checklist says so. The review file itself was not edited; it is a record of what was true on 2026-12-24.
- **S2: what the log line carries.** Fixed text plus the error class (`Error`). Not the message, the path, the token or the IP. The cost is that the line does not say whether the table is missing or the database is unreachable.
- **S2: what fail-open does and does not rescue.** It rescues the case where only the limiter is broken, such as the `rate_limit` table missing. With the whole database unreachable the share page's own query still fails and returns 500; that was reproduced locally and is outside this finding.
- **S3: the page tells people to email "the person who sent you this page".** The page had no address on it, and none was invented. The hidden key and honeypot fields were removed with the submit path, since nothing is posted. `/api/intake` is unchanged. Dead CSS for the old status and "submitted" panels was left in place.
- **A3: the label is `C.ink`.** Computed contrast on `C.amberSoft`: 14.73:1 (was 3.41:1 with `C.amber`; the review rounded that to 3.4). The palette in `theme.ts` and `reference/` are untouched.
- **N6: the step bar wraps.** Between "make it evident it scrolls" and "make all steps fit", wrapping was the smaller change and hides nothing. At 375px it is two rows. The cosmetic cost is that the line under the bar sits below the second row only.
- **N6: wording.** "Cost / effort (inverse) scored 2 out of 5." became "Cost and effort scored 2 out of 5. A low score here means expensive to build and run." Only in the demo's parked-case list; the engine's label is unchanged.
- **CI does not run on this pull request as opened.** `.github/workflows/ci.yml` runs on pull requests into `main` only, and this one is based on the review branch as the task required. Changing the workflow was out of scope. The local gate ran; integration and e2e have not run on these commits. See "Decisions for Shane" in the pull request.
- **Local probes.** As in D-04: the production build was started locally with a dummy `DATABASE_URL` that points at nothing, to look at `/demo`, `/` and `/discovery.html` at 375px and to see the fail-open log line. No real database, no Vercel, no email and no model call was touched. The server was stopped afterwards.
