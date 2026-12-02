import { expect, test } from "@playwright/test";

test("앱이 렌더링된다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.locator("main")).toBeVisible();
});
