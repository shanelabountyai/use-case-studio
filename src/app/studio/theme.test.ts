import { describe, it, expect } from "vitest";
import { inputStyle } from "./theme";

/* Pre-deploy review 2026-12-24, finding A1. An inline `outline: none` beats the
   global `input:focus-visible` ring in globals.css, so every text input lost
   its keyboard focus indicator (WCAG 2.4.7), including the owner's name field
   in the people check on the public /demo. */
describe("inputStyle", () => {
  it("does not switch off the focus outline", () => {
    expect("outline" in inputStyle).toBe(false);
  });
});
