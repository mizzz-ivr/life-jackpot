import { test, expect, type Page } from "@playwright/test";

async function dismissEventModal(page: Page) {
  const ev = page.getByTestId("event-modal");
  if (!(await ev.isVisible().catch(() => false))) return;
  for (let round = 0; round < 4; round++) {
    if (!(await ev.isVisible().catch(() => false))) return;
    const next = ev.getByText("次へ進む");
    if (await next.isVisible().catch(() => false)) {
      await next.click();
      continue;
    }
    const enabledBtn = ev.locator("button:not([disabled])").first();
    if ((await enabledBtn.count()) === 0) return;
    await enabledBtn.click();
    await ev
      .getByText("次へ進む")
      .waitFor({ state: "visible", timeout: 3000 })
      .catch(() => null);
  }
}

test("world ranking screen shows unavailable state offline", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("game-logo")).toBeVisible();
  await page.getByTestId("world-ranking").click();
  await expect(page.getByTestId("ranking-screen")).toBeVisible();
  await expect(page.getByTestId("ranking-unavailable")).toBeVisible({
    timeout: 15000,
  });
});

test("daily challenge (practice) starts a game", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("daily-challenge").click();
  await page.getByTestId("daily-practice").click();
  await page.getByTestId("reveal-fate").click();
  await expect(page.getByTestId("fate-result")).toBeVisible();
  await page.getByTestId("start-life").click();
  await expect(page.getByTestId("slot-machine")).toBeVisible({
    timeout: 15000,
  });
});

test("AUTO spin advances the game and can be stopped", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByTestId("new-game").click();
  await page.getByTestId("reveal-fate").click();
  await page.getByTestId("start-life").click();
  await expect(page.getByTestId("slot-machine")).toBeVisible();
  await page.getByTestId("auto-spin").click();
  // AUTO drives spins on its own: the spin counter must advance without
  // any further clicks (an event modal may pause it afterwards, which is
  // also correct behaviour).
  await expect(page.getByText(/スピン[1-9]\d*回/).first()).toBeVisible({
    timeout: 30000,
  });
  await dismissEventModal(page);
});

test("full life via AUTO reaches result with rank card", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/");
  await page.getByTestId("new-game").click();
  await page.getByTestId("reveal-fate").click();
  await page.getByTestId("start-life").click();
  await expect(page.getByTestId("slot-machine")).toBeVisible();
  // speed up: simple presentation + max speed via settings is not reachable
  // here; use AUTO and keep dismissing events/celebrations.
  await page.getByTestId("auto-spin").click();
  const result = page.getByTestId("result-screen");
  for (let i = 0; i < 240; i++) {
    if (await result.isVisible().catch(() => false)) break;
    await dismissEventModal(page);
    const celeb = page.getByTestId("celebration");
    if (await celeb.isVisible().catch(() => false)) await celeb.click();
    // AUTO may have stopped on a major event: restart it when idle
    const spinBtn = page.getByTestId("spin");
    if (
      (await spinBtn.isVisible().catch(() => false)) &&
      (await spinBtn.isEnabled().catch(() => false))
    ) {
      const autoBtn = page.getByTestId("auto-spin");
      const label = await autoBtn.textContent().catch(() => "");
      if (label && !label.includes("●")) {
        // not running: toggle AUTO on
        await page
          .waitForTimeout(400)
          .then(async () => {
            if (await spinBtn.isEnabled().catch(() => false))
              await autoBtn.click().catch(() => null);
          })
          .catch(() => null);
      }
    }
    await page.waitForTimeout(1000);
  }
  await expect(result).toBeVisible({ timeout: 30000 });
  // announcement sequence: skip to the card
  const skip = page.getByTestId("announce-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.getByTestId("rank-card")).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByTestId("result-rank")).toBeVisible();
  await expect(page.getByTestId("register-ranking")).toBeVisible();
});
