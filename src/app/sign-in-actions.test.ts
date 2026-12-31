import { describe, it, expect, vi, beforeEach } from "vitest";

// The limiter's DB: record each key hit, answer with the count the DB would return.
let returnedCount = 1;
const keys: string[] = [];
vi.mock("@/db", () => ({
  db: {
    insert: () => {
      const q = {
        values: (v: { key: string }) => { keys.push(v.key); return q; },
        onConflictDoUpdate: () => q,
        returning: async () => [{ count: returnedCount }],
      };
      return q;
    },
  },
}));

const signIn = vi.fn();
vi.mock("@/auth", () => ({ signIn: (...a: unknown[]) => signIn(...a) }));

let forwardedFor: string | null = "203.0.113.7, 10.0.0.1";
vi.mock("next/headers", () => ({
  headers: async () => new Headers(forwardedFor ? { "x-forwarded-for": forwardedFor } : {}),
}));

// The real redirect() throws to stop the action; do the same.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); },
}));

import { emailSignIn, googleSignIn } from "./sign-in-actions";
import { LIMITS } from "@/lib/rate-limit";

const form = (email: string) => { const fd = new FormData(); fd.set("email", email); return fd; };

beforeEach(() => { keys.length = 0; returnedCount = 1; forwardedFor = "203.0.113.7, 10.0.0.1"; signIn.mockReset(); });

describe("emailSignIn (S1: the home page's email form)", () => {
  it("counts the request against the same per-IP bucket as POST /api/auth/signin, then signs in", async () => {
    returnedCount = LIMITS.signInPerIp.limit; // the last one allowed
    await emailSignIn(form("a@example.com"));
    expect(keys).toEqual(["signin:203.0.113.7"]);
    expect(signIn).toHaveBeenCalledWith("resend", { email: "a@example.com", redirectTo: "/studio" });
  });

  it("sends no email once the limit is passed, and redirects to the home page's error state", async () => {
    returnedCount = LIMITS.signInPerIp.limit + 1;
    await expect(emailSignIn(form("a@example.com"))).rejects.toThrow("REDIRECT /?error=too-many");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("answers the same way whatever address was typed", async () => {
    returnedCount = LIMITS.signInPerIp.limit + 1;
    await expect(emailSignIn(form("someone-else@example.org"))).rejects.toThrow("REDIRECT /?error=too-many");
    await expect(emailSignIn(form(""))).rejects.toThrow("REDIRECT /?error=too-many");
    expect(keys).toEqual(["signin:203.0.113.7", "signin:203.0.113.7"]); // keyed by IP only, never by email
  });

  it("fails closed when the limiter itself fails: no email, a plain error state, and no personal data in the log", async () => {
    const logged: unknown[][] = [];
    const log = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => { logged.push(a); });
    const { db } = await import("@/db");
    // Drizzle's real message carries the query parameters, which include the IP-keyed bucket.
    const insert = vi.spyOn(db, "insert").mockImplementationOnce(() => { throw new Error("Failed query: … params: signin:203.0.113.7,2026-12-30"); });
    await expect(emailSignIn(form("a@example.com"))).rejects.toThrow("REDIRECT /?error=signin-unavailable");
    expect(signIn).not.toHaveBeenCalled();
    expect(logged).toHaveLength(1);
    const line = logged[0].map(String).join(" ");
    expect(line).toContain("rate-limit");
    expect(line).not.toContain("203.0.113.7");
    expect(line).not.toContain("a@example.com");
    expect(line).not.toContain("Failed query");
    insert.mockRestore(); log.mockRestore();
  });
});

describe("googleSignIn", () => {
  it("starts Google sign-in without touching the limiter (it sends no email)", async () => {
    await googleSignIn();
    expect(keys).toEqual([]);
    expect(signIn).toHaveBeenCalledWith("google", { redirectTo: "/studio" });
  });
});
