import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

// auth(handler) wraps the middleware with the session; here it just hands the handler back.
vi.mock("@/auth", () => ({ auth: (handler: unknown) => handler }));
vi.mock("@/db", () => ({ db: {} }));

const hit = vi.fn();
vi.mock("@/lib/rate-limit", async (original) => ({
  ...(await original<typeof import("@/lib/rate-limit")>()),
  hit: (...a: unknown[]) => hit(...a),
}));

import middleware from "./middleware";

type Handler = (req: NextRequest & { auth?: unknown }) => Promise<Response | undefined>;
const run = (path: string, auth: unknown = null) => {
  const req = new NextRequest(`https://studio.test${path}`, { headers: { "x-forwarded-for": "203.0.113.7" } });
  return (middleware as unknown as Handler)(Object.assign(req, { auth }));
};

let logged: unknown[][] = [];
beforeEach(() => {
  hit.mockReset();
  logged = [];
  vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => { logged.push(a); });
});
afterEach(() => { vi.restoreAllMocks(); });

describe("middleware, public share reads (/s/*)", () => {
  it("lets the request through when within the limit", async () => {
    hit.mockResolvedValue(true);
    expect(await run("/s/abc")).toBeUndefined();
    expect(hit).toHaveBeenCalledWith("share:203.0.113.7", { limit: 60, windowMs: 60_000 });
    expect(logged).toEqual([]);
  });

  it("still answers 429 when the limit is truly exceeded", async () => {
    hit.mockResolvedValue(false);
    const res = await run("/s/abc");
    expect(res?.status).toBe(429);
    expect(res?.headers.get("Retry-After")).toBe("60");
  });

  it("fails open when the limiter throws, and logs a line with no personal data (S2)", async () => {
    // Drizzle's real error message carries the query parameters, which include the IP-keyed bucket.
    hit.mockRejectedValue(new Error("Failed query: insert into rate_limit … params: share:203.0.113.7,2026-12-30"));
    expect(await run("/s/secret-token-value")).toBeUndefined(); // continues to the page, no 500
    expect(logged).toHaveLength(1);
    const line = logged[0].map(String).join(" ");
    expect(line).toContain("rate-limit");
    expect(line).not.toContain("203.0.113.7");
    expect(line).not.toContain("secret-token-value");
    expect(line).not.toContain("Failed query");
  });
});

describe("middleware, /studio/*", () => {
  it("redirects to the home page without a session and never consults the limiter", async () => {
    const res = await run("/studio");
    expect(res?.status).toBe(307);
    expect(res?.headers.get("location")).toBe("https://studio.test/");
    expect(hit).not.toHaveBeenCalled();
  });

  it("lets a signed-in request through", async () => {
    expect(await run("/studio", { user: { id: "u1" } })).toBeUndefined();
  });
});
