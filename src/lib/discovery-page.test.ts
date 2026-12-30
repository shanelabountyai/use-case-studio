import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* Review finding S3, decided by Shane on 2026-12-30: online intake is off.
   The static page must not try to submit, must say so plainly, and must point
   at the download it already offers instead of an invented address. The
   /api/intake route is unchanged and still refuses without INTAKE_KEY. */
const html = readFileSync(join(process.cwd(), "public/discovery.html"), "utf8");

describe("public/discovery.html with intake turned off", () => {
  it("never calls the intake endpoint or any other", () => {
    expect(html).not.toContain("/api/intake");
    expect(html).not.toMatch(/\bfetch\s*\(/);
    expect(html).not.toContain("XMLHttpRequest");
    expect(html).not.toContain("sendBeacon");
    expect(html).not.toMatch(/<form[^>]*\baction=/i);
  });

  it("has no submit control and no shared-key field", () => {
    expect(html).not.toMatch(/type=["']?submit/i);
    expect(html).not.toMatch(/name=["']key["']/);
    expect(html).not.toMatch(/Submit to practitioner/i);
  });

  it("says plainly that online intake is closed and to email the completed form", () => {
    expect(html).toContain("Online intake is closed");
    expect(html).toMatch(/email (the|that) file/i);
    expect(html).not.toMatch(/goes straight to the practitioner/i);
    expect(html).not.toMatch(/your intake was submitted/i);
  });

  it("keeps the download path it already had, and invents no email address", () => {
    expect(html).toContain("function downloadAnswers()");
    expect(html.match(/onclick="downloadAnswers\(\)"/g)?.length).toBeGreaterThanOrEqual(2); // top bar and the closing note
    expect(html).toContain("window.print()");
    expect(html).not.toMatch(/mailto:/i);
    expect(html).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/); // no address anywhere on the page
  });

  it("still carries the fields the practitioner needs", () => {
    for (const name of ["Company", "Your name", "email", "Problem", "Current cost", "Users", "Desired outcome", "Acceptance bar", "Data sources", "Task shape", "Latency", "Oversight", "Budget", "Compliance"]) {
      expect(html).toContain(`name="${name}"`);
    }
  });
});
