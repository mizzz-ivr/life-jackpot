import { test, expect, type Page } from "@playwright/test";

/**
 * イベントモーダルが出ていれば、押せる選択肢を押して結果画面を閉じる。
 * 乱数で選ばれるイベントによっては先頭ボタンが無効（所持金不足など）の
 * ことがあるため、「最初の有効なボタン」をポーリングで探す。
 * モーダル自体が出ないケースもあるので、その場合は何もしない。
 */
async function dismissEventModal(page: Page) {
  const ev = page.getByTestId("event-modal");
  const appeared = await ev
    .waitFor({ state: "visible", timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  if (!appeared) return;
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
    // 選択結果（次へ進む）が出るまで少し待つ
    await ev
      .getByText("次へ進む")
      .waitFor({ state: "visible", timeout: 3000 })
      .catch(() => null);
  }
}

test("title -> creation -> game -> spin", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("game-logo")).toBeVisible();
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
  // CI の低速環境では dev サーバーの初回コンパイル＋スピン演出＋
  // イベント処理で既定の30秒を超えることがあるため延長する
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByTestId("new-game").click();
  await page.getByTestId("reveal-fate").click();
  await page.getByTestId("start-life").click();
  await expect(page.getByTestId("slot-machine")).toBeVisible();
  await page.getByTestId("spin").click();
  await expect(page.getByTestId("spin-result")).toBeVisible({ timeout: 15000 });
  await dismissEventModal(page);
  await page.reload();
  await expect(page.getByTestId("slot-machine")).toBeVisible({
    timeout: 15000,
  });
});
