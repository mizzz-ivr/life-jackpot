import { test, expect } from "@playwright/test";

test("title -> creation -> game -> spin", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("LIFE")).toBeVisible();
  await page.getByTestId("new-game").click();
  await page.getByTestId("player-name").fill("テスト太郎");
  await page.getByTestId("reveal-fate").click();
  await expect(page.getByTestId("fate-result")).toBeVisible();
  await page.getByTestId("start-life").click();
  await expect(page.getByTestId("slot-machine")).toBeVisible();
  await page.getByTestId("spin").click();
  await expect(page.getByTestId("spin-result")).toBeVisible({ timeout: 15000 });
});

test("reload restores save", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("new-game").click();
  await page.getByTestId("reveal-fate").click();
  await page.getByTestId("start-life").click();
  await page.getByTestId("spin").click();
  await expect(page.getByTestId("spin-result")).toBeVisible({ timeout: 15000 });
  const ev = page.getByTestId("event-modal");
  if (await ev.isVisible().catch(() => false)) {
    const btn = ev.locator("button").first();
    await btn.click();
    const next = ev.getByText("次へ進む");
    if (await next.isVisible().catch(() => false)) await next.click();
  }
  await page.reload();
  await expect(page.getByTestId("slot-machine")).toBeVisible({
    timeout: 10000,
  });
});
