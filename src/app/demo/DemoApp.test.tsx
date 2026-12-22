// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { DemoApp } from "./DemoApp";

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
});
