// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { DemoApp } from "./DemoApp";
import { evaluate } from "@/lib/engine";
import { DEMO_SCENARIOS } from "@/lib/demo";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const step = (name: RegExp) => fireEvent.click(within(screen.getByRole("navigation", { name: "Steps" })).getByRole("button", { name }));
const card = () => screen.getByTestId("call-card").textContent;

describe("DemoApp", () => {
  it("moves the call from HOLD to conditions to GO as answers improve, with no network calls", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<DemoApp />);
    step(/People check/);
    expect(card()).toContain("HOLD");
    fireEvent.click(screen.getByLabelText("One named person"));
    expect(card()).toContain("HOLD"); // time still blocks
    fireEvent.click(screen.getByLabelText("Time is set aside"));
    expect(card()).toContain("GO WITH CONDITIONS");
    fireEvent.click(screen.getByLabelText("On board, and will run their team differently"));
    fireEvent.click(screen.getByLabelText("Written down"));
    fireEvent.click(screen.getByLabelText("A usage measure and a reviewer are agreed"));
    expect(card()).toContain("GO WITH CONDITIONS"); // the owner still has no name
    fireEvent.change(screen.getByLabelText("Owner's name or role"), { target: { value: "Head of Brand" } });
    expect(card()).toContain("the people and process around it are ready");
    fireEvent.click(screen.getByText("Reset"));
    expect(card()).toContain("HOLD");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("offers no plan for the parked case", () => {
    render(<DemoApp />);
    fireEvent.click(screen.getByText("Not worth building yet"));
    step(/Delivery plan/);
    expect(card()).toContain("NO-GO");
    expect(screen.getByText("No plan, on purpose")).toBeTruthy();
    expect(screen.queryByText("CPMAI-aligned delivery plan")).toBeNull();
  });
  it("words the parked case's low scores so an outsider can read them (N6a)", () => {
    render(<DemoApp />);
    fireEvent.click(screen.getByText("Not worth building yet"));
    step(/Delivery plan/);
    const ev = evaluate(DEMO_SCENARIOS[2].uc);
    const low = ev.contribs.filter((c) => c.score <= 2);
    const cost = low.find((c) => c.key === "cost")!;
    expect(cost).toBeDefined(); // the line the review quoted comes from this case
    const items = within(screen.getByText("No plan, on purpose").closest("section")!).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toHaveLength(low.length); // same dimensions listed, nothing added or dropped
    expect(items.join(" ")).not.toMatch(/inverse/i);
    expect(items).toContain(`Cost and effort scored ${cost.score} out of 5. A low score here means expensive to build and run.`);
    for (const c of low.filter((c) => c.key !== "cost")) expect(items).toContain(`${c.label} scored ${c.score} out of 5.`);
  });
  // jsdom does no layout: this pins the wrapping classes only. That all five steps
  // are on screen at 375px was checked in Chromium (see NEXT.md, 2026-12-30).
  it("sets the step bar to wrap, not to scroll sideways (N6b)", () => {
    render(<DemoApp />);
    const nav = screen.getByRole("navigation", { name: "Steps" });
    expect(nav.className.split(/\s+/)).toContain("flex-wrap");
    expect(nav.className).not.toMatch(/overflow-x-(auto|scroll|hidden)/);
    expect(within(nav).getAllByRole("button")).toHaveLength(5);
  });
});
