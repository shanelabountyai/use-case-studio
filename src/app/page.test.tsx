import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/auth", () => ({ auth: async () => null, signIn: vi.fn(), signOut: vi.fn() }));
vi.mock("@/db", () => ({ db: {} }));

import Home from "./page";

const html = async (searchParams: Record<string, string | string[]>) =>
  renderToStaticMarkup(await Home({ searchParams: Promise.resolve(searchParams) }));

describe("Home, signed out", () => {
  it("says plainly when sign-in was refused for too many attempts (S1)", async () => {
    const out = await html({ error: "too-many" });
    expect(out).toContain('role="alert"');
    expect(out).toContain("Too many sign-in attempts. Try again later.");
  });

  it("says plainly when email sign-in could not be checked against the limit", async () => {
    const out = await html({ error: "signin-unavailable" });
    expect(out).toContain('role="alert"');
    expect(out).toContain("Email sign-in is unavailable right now. Try again later.");
  });

  it("shows no message otherwise", async () => {
    expect(await html({})).not.toContain('role="alert"');
    expect(await html({ error: "something-else" })).not.toContain('role="alert"');
  });
});
