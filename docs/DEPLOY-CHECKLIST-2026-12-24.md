# Deploy checklist, 2026-12-24

Hand steps for Shane, in order. Background and evidence are in `docs/reviews/PRE-DEPLOY-2026-12-24.md`.

**What is going out:** `main`, 22 commits ahead of the live build (`a2977c5`, 2026-09-26). Either `2aac0f5` as reviewed, or `main` after merging the review pull request, which adds three small fixes and docs.

**Before you start:** in Vercel, open Deployments and note the current production deployment (the one built from `a2977c5`). That is what you roll back to.

## 1. Apply the migration first

The new code returns 500 on share links, intake and sign-in posts until the `rate_limit` table exists. The live build ignores the table, so doing this first is safe.

Updated 2026-12-30 (branch `fix/pre-deploy-2026-12-30`): with that branch merged, share links no longer fail on a missing table (the limiter fails open, S2), but the home page's email sign-in now needs the table too and refuses with "Email sign-in is unavailable right now" without it (S1). The order is unchanged: migrate first.

1. Get the production connection string from the Neon console (production is `ep-restless-shape-…`; local is `ep-plain-star-…`). Use the direct, unpooled string if the pooled one errors.
2. Run it for this one command only, without saving it to `.env`:
   ```
   DATABASE_URL="<production string>" npm run db:migrate
   ```
3. Check it landed, in the Neon SQL editor:
   ```sql
   select count(*) from rate_limit;
   ```
   It should return `0`, not an error.

If `db:migrate` tries to re-create tables that already exist, stop. That would mean production's migration history is out of step, and it needs a look before anything else.

## 2. Confirm the environment variables (Vercel, Production)

The server now checks these at start-up. One bad value gives a 500 on every page, `/demo` included. Names only; never paste values into a doc or a chat.

| Name | Rule |
|---|---|
| `DATABASE_URL` | must be set |
| `AUTH_SECRET` | must be set |
| `AUTH_RESEND_KEY` | **must be set in Production (new rule)** |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | needed for Google sign-in |
| `CRON_SECRET` | needed for the daily worker and the rate-limit clean-up |
| `ANTHROPIC_API_KEY` | needed only if Kickoff is on |
| `KICKOFF_ENABLED`, `KICKOFF_KILL_SWITCH` | if set, exactly `true` or `false` |
| `KICKOFF_TOKEN_CAP`, `KICKOFF_TIMEOUT_MS`, `KICKOFF_MAX_CONCURRENT`, `KICKOFF_DAILY_CEILING` | if set, digits only |
| `KICKOFF_MODEL` | if set, not empty |
| `INTAKE_KEY`, `INTAKE_OWNER_EMAIL` | optional; the email must be a valid address. **Intake is off by decision (Shane, 2026-12-30, finding S3):** `/discovery.html` no longer submits and tells the visitor to download their answers and email the file. Leave `INTAKE_KEY` unset; `/api/intake` then accepts nothing (a well-formed submission gets 503), which is the intended state |
| `AUTH_TRUST_HOST` | not needed on Vercel; if set, exactly `true` or `false` |
| `ALLOW_CLOUD_DB` | should not be set in Production |

## 3. Deploy

Auto-deploy is off, so nothing ships on push.

```
vercel deploy --prod
```

Watch the build finish. Then open the deployment's logs and look for `Invalid environment:`. If it appears, it names the variable; fix it and redeploy.

## 4. Smoke test

Do these in a private window unless it says otherwise.

1. **`/demo`.** The header reads `score: BUILD · call: HOLD`. Go to People check, pick "One named person" (still HOLD), then "Time is set aside" (GO WITH CONDITIONS). Open case 3, Delivery plan: it says "No plan, on purpose". Try it once on a phone.
2. **Home page.** `/` loads signed out and shows the demo button.
3. **Sign-in.** In a normal window, sign in with Google and land on `/studio`. Then try email sign-in with your own address, and once with an address that is not on the Resend account. If the second never arrives, finding S4 is confirmed.
4. **A share link.** In `/studio`, open a case and create a share link. Open it in the private window: the brief renders, with no people check on it. Revoke it and reload: 404.
5. **Protected pages.** In the private window, `/studio` sends you back to `/`.
6. **The worker.** After the next 06:00 UTC run, check the logs show 200 for `/api/kickoff/worker`.

## 5. Rollback

If anything in step 4 fails and the cause isn't obvious within a few minutes:

1. In Vercel, Deployments, find the deployment noted before you started and promote it back to production (Instant Rollback, or `vercel rollback`).
2. Leave the `rate_limit` table where it is. The old build never reads it, and dropping it would break the next attempt.
3. Note what failed and the log line, so the next run can start from it.

## After the deploy

Decisions still open, none of them blocking: S4 (email sign-in sender), N1 (whether an unanswered people check should appear in the markdown export).

Updated 2026-12-30: S1, S2, S3 and A3 were decided by Shane and are handled on branch `fix/pre-deploy-2026-12-30` (see `NEXT.md` and D-05). S3 was decided as "turn intake off": the discovery page says online intake is closed and no longer submits. To turn intake back on later, the page needs its submit path restored as well as `INTAKE_KEY` set.
