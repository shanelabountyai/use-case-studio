"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { hit, clientIp, LIMITS } from "@/lib/rate-limit";

/* The home page signs in through these server actions, which call signIn()
   directly and so never pass through POST /api/auth/signin/* where the
   scorecard K5 limiter sits (review finding S1, 2026-12-24).

   The email action sends a magic-link email on every call, so it counts against
   the same per-IP bucket as the route handler (`signin:<ip>`): the two paths
   share one allowance instead of getting one each. The check runs before
   signIn() and is keyed by IP only, so the answer never depends on the address
   typed and says nothing about whether an account exists.

   If the limiter itself fails (database unreachable, table missing) this path
   fails closed: no email is sent and the visitor is told sign-in is unavailable.
   The log line is fixed text plus the error class; the error message is left out
   because it can carry the query parameters, which hold the IP. redirect() stays
   outside the try so its NEXT_REDIRECT is never swallowed. */
export async function emailSignIn(formData: FormData) {
  const ip = clientIp({ headers: await headers() });
  let ok: boolean;
  try {
    ok = await hit(`signin:${ip}`, LIMITS.signInPerIp);
  } catch (err) {
    console.error("[rate-limit] sign-in limiter failed; email sign-in refused.", err instanceof Error ? err.name : "unknown");
    redirect("/?error=signin-unavailable");
  }
  if (!ok) redirect("/?error=too-many");
  await signIn("resend", { email: formData.get("email"), redirectTo: "/studio" });
}

/* Not limited here (D-05): starting Google sign-in sends no email and writes
   nothing, and counting it would spend the shared email allowance of everyone
   behind the same address. */
export async function googleSignIn() {
  await signIn("google", { redirectTo: "/studio" });
}
