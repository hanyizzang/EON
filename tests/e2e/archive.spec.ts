import { expect, test } from "@playwright/test";
import type { GenerationView } from "../../src/lib/generation";

test("조향 중 ARCHIVE로 이동하고 새로고침해도 결과가 한 장의 카드로 저장된다", async ({ page }) => {
  const base: GenerationView = {
    id: "archive-regression",
    code: "PLB-261203-TEST",
    createdAt: "2026-12-03T02:00:00.000Z",
    ingredientIds: ["frost-01"],
    stage: "PENDING",
    assets: {
      text: { status: "pending" },
      image: { status: "pending" },
      model3d: { status: "pending" },
      mood: { status: "pending" },
    },
    urls: {},
  };
  let generation = base;

  await page.route("**/api/generations", async (route) => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ ingredientIds: base.ingredientIds });
    await route.fulfill({ status: 202, json: { id: base.id } });
  });
  await page.route(`**/api/generations/${base.id}`, (route) => route.fulfill({ json: generation }));
  await page.route("**/archive-test-bottle.png", (route) => route.fulfill({
    contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2kAAAAASUVORK5CYII=", "base64"),
  }));
  await page.route("**/archive-test-mood.png", (route) => route.fulfill({ contentType: "image/png", body: "test mood" }));

  await page.goto("/blend");
  await page.getByRole("button", { name: /Yuzen/ }).click();
  await page.getByRole("button", { name: "SYNTHESIZE" }).click();
  await expect(page).toHaveURL(`/synthesis/${base.id}`);
  await page.getByRole("link", { name: "ARCHIVE", exact: true }).click();
  await expect(page.getByText("아직 저장된 향이 없습니다.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("아직 저장된 향이 없습니다.")).toBeVisible();

  generation = {
    ...base,
    stage: "IMAGE_READY",
    assets: { ...base.assets, text: { status: "succeeded" }, image: { status: "succeeded" } },
    profile: {
      name: "Frost Garden",
      nameKo: "서리 정원",
      description: "차갑고 맑은 향.",
      scentKeywords: ["서리"],
      designConcept: { silhouette: "Round", material: "Glass", surface: "Frosted", mood: "Cool" },
      bottlePrompt: "",
      moodPrompt: "",
    },
    urls: { image: "/archive-test-bottle.png" },
  };

  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Frost Garden" }) });
  await expect(card).toHaveCount(1, { timeout: 12_000 });
  await expect(card.getByText("Yuzen")).toBeVisible();
  await expect(card.getByRole("img")).toHaveAttribute("src", /^blob:/);
  await expect(card.getByRole("link")).toHaveAttribute("href", `/result/${base.id}`);

  generation = {
    ...generation,
    assets: { ...generation.assets, model3d: { status: "failed" }, mood: { status: "succeeded" } },
    urls: { ...generation.urls, mood: "/archive-test-mood.png" },
  };
  await card.getByLabel("Frost Garden 기록 관리").click();
  await expect(card.getByRole("button", { name: "Mood 다운로드" })).toBeVisible({ timeout: 12_000 });

  await page.reload();
  await expect(card).toHaveCount(1);
  await expect(card.getByRole("img")).toHaveAttribute("src", /^blob:/);
});
