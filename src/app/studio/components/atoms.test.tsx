// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Flag } from "./atoms";
import { C } from "../theme";

afterEach(cleanup);

/* WCAG 2.x contrast ratio between two #RRGGBB colours. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const toHex = (rgb: string) =>
  "#" + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();

describe("Flag", () => {
  it("draws the amber FLAG label in a colour that meets AA on its background (A3)", () => {
    render(<Flag sev="warn">Data owner not named</Flag>);
    const label = screen.getByText("flag");
    const box = label.parentElement!;
    const ratio = contrast(toHex(label.style.color), toHex(box.style.backgroundColor));
    expect(toHex(box.style.backgroundColor)).toBe(C.amberSoft);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(toHex(label.style.color)).toBe(C.ink);
  });

  it("keeps the amber bar as the cue", () => {
    render(<Flag sev="warn">Data owner not named</Flag>);
    const box = screen.getByText("flag").parentElement!;
    expect(toHex(box.style.borderLeftColor)).toBe(C.amber);
    expect(box.style.borderLeftWidth).toBe("3px");
  });

  it("leaves the critical flag as it was", () => {
    render(<Flag sev="critical">No data</Flag>);
    const label = screen.getByText("critical");
    expect(toHex(label.style.color)).toBe(C.red);
    expect(toHex(label.parentElement!.style.borderLeftColor)).toBe(C.red);
    expect(contrast(C.red, C.redSoft)).toBeGreaterThanOrEqual(4.5);
  });
});
