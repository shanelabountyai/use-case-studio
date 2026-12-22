import { test, expect } from "@playwright/test";

test("public demo: no session, call moves from HOLD when blockers clear", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /See the demo/ }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await page.getByRole("navigation", { name: "Steps" }).getByRole("button", { name: /People check/ }).click();
  const card = page.getByTestId("call-card");
  await expect(card).toContainText("HOLD");
  await page.getByLabel("One named person").check();
  await page.getByLabel("Time is set aside").check();
  await expect(card).toContainText("GO WITH CONDITIONS");
});
