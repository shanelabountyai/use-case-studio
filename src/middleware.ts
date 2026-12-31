import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { hit, clientIp, LIMITS, tooMany } from "@/lib/rate-limit";

/* Rate limit for the public /s/[token] reads (scorecard K5). Counters live in
   Postgres (src/lib/rate-limit.ts), so the cap holds across every edge or
   serverless instance and survives cold starts — the old per-instance Map did
   neither. It is not the primary control: the 192-bit token already makes
   brute-forcing a link infeasible, so this caps resource abuse (each hit runs
   DB queries + evaluate), not guessing. */
export default auth(async (req) => {
  const { pathname } = req.nextUrl;

  // Public share reads: no auth, but rate-limited.
  if (pathname.startsWith("/s/")) {
    // Fail open (review finding S2): the limiter is a secondary control, so its
    // own failure (database unreachable, table missing) must not take the page
    // down. The log line is fixed text plus the error class: the error message
    // is left out because it can carry the query parameters, which hold the IP.
    let ok = true;
    try {
      ok = await hit(`share:${clientIp(req)}`, LIMITS.shareReadPerIp);
    } catch (err) {
      console.error("[rate-limit] share-read limiter failed; request allowed through.", err instanceof Error ? err.name : "unknown");
    }
    if (!ok) {
      return new NextResponse("Too many requests", tooMany(60));
    }
    return; // continue to the public page
  }

  // Everything else matched here (/studio/*) requires a session.
  if (!req.auth) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }
});

export const config = {
  matcher: ["/studio/:path*", "/s/:path*"],
};
