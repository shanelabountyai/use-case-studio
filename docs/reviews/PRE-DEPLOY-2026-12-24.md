# Pre-deploy review, 2026-12-24

**Verdict: deploy after two hand steps.** No blocking code defect was found in the 22 commits between what is live and `main`. The two things that would break production are both about order and configuration, and neither can be fixed from a branch:

1. Apply migration `0004_rate_limit` to the production database **before** deploying (M1).
2. Confirm the production environment variables pass the new boot check (M2).

**Reviewed:** `git diff a2977c5..origin/main`, where `a2977c5` is the live build (2026-09-26) and `origin/main` is `2aac0f5` (unchanged since preflight). 22 commits, 85 files.

**Counts:** 2 MUST-FIX (0 fixed, 2 are hand steps for Shane), 9 SHOULD-FIX (4 fixed, 5 left), 10 NOTE.

**How to read the evidence.** "Reproduced" means I ran the production build locally (`next start`) with a dummy `DATABASE_URL` that points at nothing, and saw the result. "Read" means I read the code and did not run that path. No real database, no Vercel, no email and no model call was touched.

---

## MUST-FIX before deploy

### M1. The new code needs the `rate_limit` table on every public write and every share read — hand step, not fixed

- **Where:** `src/middleware.ts:16`, `src/app/api/intake/route.ts:53`, `src/app/api/auth/[...nextauth]/route.ts:13`, all calling `hit()` in `src/lib/rate-limit.ts:31`. Table created by `drizzle/0004_rate_limit.sql`.
- **What happens:** `hit()` has no error handling. If its query throws, the caller returns 500. Reproduced with an unreachable database: `GET /s/abc` → 500, `POST /api/intake` → 500, `POST /api/auth/signin/resend` → 500. A missing table throws on the same line; I did not reproduce that exact case because it needs a real Postgres.
- **Why it matters:** if the code is deployed before the migration, every share link returns 500 until the migration lands. This repo has missed a production migration before (`WHEN-READY-TO-UPGRADE.md:9-14`: production sat on `0000` while local was on `0003`).
- **Order is safe one way only.** The migration adds one table and touches nothing else, and the live build never reads it. So migrate first, then deploy. `drizzle-kit generate` reports "No schema changes", so `schema.ts` and the migration agree.
- **Not affected before the migration:** `/demo`, `/` signed out, `/studio`, and the sign-in buttons on the home page (see S1 for why those skip the limiter).

### M2. A single bad environment variable now takes down every page — hand step, not fixed

- **Where:** `src/instrumentation.ts:5-10` runs `parseEnv` (`src/lib/env.ts:44-61`) at server start.
- **What happens:** reproduced three ways, each giving 500 on `/` **and** `/demo`:
  - `DATABASE_URL` unset;
  - `VERCEL_ENV=production` with `AUTH_RESEND_KEY` unset (`env.ts:57`);
  - `KICKOFF_ENABLED=1` (must be exactly `true` or `false`, `env.ts:9`).
- **New rules compared with the live build**, which had no boot check:
  - `AUTH_RESEND_KEY` is required in Production.
  - `AUTH_SECRET` is required when `NODE_ENV=production`.
  - `KICKOFF_ENABLED`, `KICKOFF_KILL_SWITCH`, `AUTH_TRUST_HOST`: only `true` or `false`.
  - `KICKOFF_TOKEN_CAP`, `KICKOFF_TIMEOUT_MS`, `KICKOFF_MAX_CONCURRENT`, `KICKOFF_DAILY_CEILING`: digits only.
  - `INTAKE_OWNER_EMAIL`: a valid email address.
  - `ALLOW_CLOUD_DB`: only `1`, and it should not be set in production.
  - A variable set to an empty string counts as unset.
- **Why it matters:** `/demo` is the page going into job applications. D-03 says it "can't fail on a cold database", which holds, but it can fail on a mistyped flag.
- **Not verified:** what production currently holds (Vercel was off-limits for this run), and whether Vercel serves the prerendered `/demo` from its CDN even when the function cannot boot. `/` is dynamic and would fail regardless.

---

## SHOULD-FIX

### S1. The sign-in rate limit does not cover the app's own sign-in forms — left (auth)

- **Where:** limiter at `src/app/api/auth/[...nextauth]/route.ts:12-16`; forms at `src/app/page.tsx:23` and `:29`.
- **What:** the limiter wraps `POST /api/auth/signin/*`. The home page signs in through server actions that call `signIn()` directly, which never passes through that route handler. So the "Sign in with email" form can request magic-link emails without limit. Read, not run: sending would have needed a real email call.
- **Why it matters:** commit `1cd9396` (K5) says sign-in is rate-limited. For the path people use, it is not. Each request sends an email through Resend.
- **Proposed patch** (not applied, not run):

```ts
// src/app/page.tsx, inside the email form's server action, before signIn()
const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
if (!(await hit(`signin:${ip}`, LIMITS.signInPerIp))) redirect("/?error=too-many");
```

### S2. A database hiccup turns every share link into a 500 — left (middleware)

- **Where:** `src/middleware.ts:16`.
- **What:** the old limiter was in memory and could not fail. The new one writes to Postgres on every `/s/*` request, and any error becomes a 500 before the page runs. Reproduced (see M1).
- **Why it matters:** the comment above it says the limiter "is not the primary control" because the token is. A secondary control should not be able to take the page down.
- **Proposed patch** (not applied, not run). The trade-off is that a database outage also switches the cap off; the page would fail on its own query in that case anyway.

```ts
const ok = await hit(`share:${clientIp(req)}`, LIMITS.shareReadPerIp).catch(() => true);
if (!ok) return new NextResponse("Too many requests", tooMany(60));
```

### S3. The public discovery form stops accepting submissions on deploy — left (needs a secret and a decision)

- **Where:** `src/app/api/intake/route.ts:80-86`; `public/discovery.html:99`.
- **What:** on the live build `INTAKE_KEY` was optional. Commit `90cab95` (K8) made it required: unset gives 503, and a wrong key gives 403. The form ships with `value=""` for the key, so it fails either way.
- **Why it matters:** anyone using `/discovery.html` after the deploy sees "Something went wrong sending this" and is told to email a download instead. The failure is tidy, but the form is dead.
- **Options for Shane:** (a) set `INTAKE_KEY` in Vercel and commit the same value into `discovery.html`, accepting that a value in a public page is a label rather than a secret; (b) leave intake off and say so on the page; (c) put the key in the link you send, read from the query string.

### S4. Email sign-in probably only works for Shane's own address — left (auth, not verified)

- **Where:** `src/auth.ts:19`, `from: "onboarding@resend.dev"`. Unchanged since the live build.
- **What:** as far as I know, Resend's shared test sender only delivers to the email address on the Resend account. If so, a hiring manager who follows "Sign in to score your own" from `/demo` and picks email gets no message.
- **Not verified:** no email was sent in this run. The smoke test in the checklist settles it. Google sign-in is a separate path.

### A1. Text inputs had no keyboard focus ring — **fixed**

- **Where:** `src/app/studio/theme.ts` (`inputStyle`).
- **What:** an inline `outline: "none"` overrode the global `input:focus-visible` ring in `globals.css`. Reproduced on `/demo`: the owner's name field in the people check reported `outline: none` when focused by keyboard.
- **Fix:** removed the inline rule. After the fix the same check reports `outline: solid 2px`. Applies to every text input and select in the studio.
- **Test:** `src/app/studio/theme.test.ts`, failed before, passes after.

### A2. The risk table could not be reached by keyboard on a phone — **fixed**

- **Where:** `src/app/studio/components/DeliverSections.tsx:123`.
- **What:** at 375px the table scrolls sideways inside a wrapper that could not take focus. axe flagged `scrollable-region-focusable` (serious) on `/demo` step 4 for cases 1 and 2.
- **Fix:** the wrapper is now focusable with `role="region"` and a label. axe is clean on that step after the fix.
- **Test:** added to `DeliverSections.test.tsx`, failed before, passes after.

### A3. The amber "FLAG" label fails contrast — left (design tokens)

- **Where:** `src/app/studio/components/atoms.tsx:33`.
- **What:** `#A97711` on `#F7EED9` at 10px is 3.4:1; WCAG AA needs 4.5:1. axe flagged it on `/demo`, case 3, step 2. It is the only contrast failure axe found across all 15 demo screens at desktop and phone widths.
- **Why left:** `theme.ts` says the palette is verbatim from the reference artifact, which `CLAUDE.md` names as the design source of truth.
- **Proposed patch** (not applied): keep the amber bar on the left as the cue and set the label text to `C.ink`.

### C3. Statements of work printed a doubled full stop — **fixed**

- **Where:** `src/lib/deliverykit.ts:155` and `:160`.
- **What:** typed text ending in a full stop was followed by the template's own. The PowerPoint for demo case 1 read "…trusting the queue.. Evaluation method". Present since the first commit, so it is in the live build too.
- **Fix:** trailing full stops are trimmed from the acceptance bar and the current cost before the sentence is built. Wording only; no score or call changed.
- **Test:** added to `deliverykit.test.ts`, failed before, passes after.

### X1. `CLAUDE.md` said a push to main deploys — **fixed**

- Auto-deploy has been off since 2026-09-29 (`vercel.json`). The line now says so and adds the migrate-before-deploy rule. One sentence in the branch rule that said "a push deploys" was reworded to match.

---

## NOTE

- **N1. D-02 and the markdown export disagree.** D-02 says the exports "change only once the check has been answered". The SOW, risk register and deck follow that (`adoption.test.ts`, "are unchanged when the check hasn't been answered"). The markdown does not: `deliverykit.ts:327` always adds section 5, so an untouched BUILD case exports "Call: NOT CALLED YET" plus six "Answer:" lines. The Deliver stage also shows the call card on every case (`DeliverStage.tsx:80`), and it prints. A test pins the markdown behaviour ("gives the same call as the screen when the check is blank"), so it looks deliberate. Shane to say which is right; nothing changed.
- **N2. Old rate-limit rows are only swept by the cron** (`src/app/api/kickoff/worker/route.ts:24`). If `CRON_SECRET` is ever unset the worker refuses the call and the table grows without bound. The comment at line 17 still says "every-minute cron"; the schedule is daily.
- **N3. The limiter trusts the first `x-forwarded-for` address** (`rate-limit.ts:26`). As far as I know Vercel overwrites that header, so it holds there. Anywhere else a client could set it, and clients with no header share one bucket.
- **N4. Limits are per IP.** People behind one office address share 60 share-link reads a minute and 10 sign-in posts per 15 minutes.
- **N5. The public brief shows the verdict sentence**, which names the weakest dimension and its score (`panels.tsx:43`), while `sharing.ts:43` strips per-dimension scores as internal. Unchanged from the live build. Non-critical flags are sent to the browser but not drawn.
- **N6. Demo polish.** The parked case lists "Cost / effort (inverse) scored 2 out of 5" (`DemoApp.tsx:148`), which reads oddly to someone outside the tool. On a phone the step bar is cut off at step 4 with no hint that it scrolls (`DemoApp.tsx:82`).
- **N7. Deck fit.** I rendered the PowerPoint for demo case 1, and for a worst case with all six answers weak, through LibreOffice. The new adoption slide and the six-section SOW slide both fit. Not checked in PowerPoint itself.
- **N8. Kickoff cron and Neon suspend still hold.** The cron is still daily and now runs one extra `DELETE`. `/demo` and a signed-out `/` make no database call, so they do not wake Neon. Each share read now does one write as well as its two reads.
- **N9. Local Google sign-in needs the new redirect URI.** The dev port moved from 3000 to 5700 (`package.json`, `SETUP.md`). Production is not affected.
- **N10. An owner name containing `$&` or `$1`** is treated as a replacement pattern at `adoption.ts:264`. Cosmetic.

---

## What was checked and held up

**Security and data isolation**
- `/demo` makes no data request. `DemoApp.test.tsx` asserts no `fetch`, and in a real browser the only requests were a prefetch of `/` and the Vercel analytics script.
- Middleware matches `/studio/*` and `/s/*` only (`middleware.ts:29`). Reproduced signed out: `/demo` 200, `/studio` 307 to `/`, `/api/use-cases` 401.
- Every changed route still scopes by user id, and the new `isUuid` guard returns the same 404 as a row the caller doesn't own.
- `toPublicBrief` is built on a blank case, so the new `adoption` field is dropped from shared briefs by default.
- 500 pages are generic. No stack trace, connection string or internal name was in any response body. Security headers are present on `/demo`.
- Cron and intake secrets are compared in constant time and refuse everything when unset.

**Correctness**
- `adoption.test.ts` checks the call over all 4,096 answer sets. I read the rules against `makeCall` and `assessAdoption` and they match D-02 and the wording on screen.
- The scoring change in `engine.ts` is wording only; the pinned 77 / BUILD case still passes.

**Demo script, step by step against the real engine**

| Script | Result |
|---|---|
| Case 1 scores 81, BUILD | 81.0, BUILD, "Quick win" |
| Header reads `score: BUILD · call: HOLD` | matches |
| People check: nobody owns it, no time | owner and time are the two blockers |
| Pick "One named person" → still hold | HOLD |
| Pick "Time is set aside" → go with conditions, lists what's left | GO WITH CONDITIONS, four items |
| Adoption plan: open items in phase one, each with a person and a done test, day-90 decision | matches |
| Case 2 tab "Ready to go" | 77, BUILD, GO |
| Case 3 is a no, no plan written | 38, PARK, NO-GO, "No plan, on purpose" |
| "three definitions of revenue and no budget" | both are in the example text |

**Accessibility on `/demo` and the people check**
- Every control is reachable by Tab with a visible ring. Radios work with Space and arrow keys, in labelled groups.
- The call card announces changes. "Next" moves focus to the case heading.
- No sideways page scroll at 375px on any of the 15 screens.

## Not verified

- Anything on Vercel: the live build, production env values, cron status.
- Integration and e2e tests locally. They need a Neon branch and secrets; CI on the pull request is the gate.
- The migration against a real database.
- Email delivery, Google sign-in, and the Build Kickoff model calls.
- The PowerPoint in PowerPoint.
