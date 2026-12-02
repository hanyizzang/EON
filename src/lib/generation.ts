import { z } from "zod";

/** AI 텍스트 구조화 응답(AI_PIPELINE.md). 서술형 정보만, 수치 점수 없음. */
export const profileSchema = z.object({
  name: z.string().describe("English perfume name, 1-3 words"),
  nameKo: z.string().describe("Korean perfume name"),
  description: z.string().describe("예상 향 설명, 한국어 2~3문장. 실제 조향을 검증했다고 주장하지 않는다."),
  scentKeywords: z.array(z.string()).describe("한국어 감각 키워드 3~5개"),
  designConcept: z.object({
    silhouette: z.string(),
    material: z.string(),
    surface: z.string(),
    mood: z.string(),
  }),
  bottlePrompt: z.string().describe("English prompt describing ONLY the bottle's unique form, material and cap"),
  moodPrompt: z.string().describe("English prompt for an atmospheric campaign scene featuring the same bottle"),
});
export type Profile = z.infer<typeof profileSchema>;

export const ASSETS = ["text", "image", "model3d", "mood"] as const;
export type AssetKey = (typeof ASSETS)[number];
export type AssetStatus = "pending" | "running" | "succeeded" | "failed";
export type AssetState = { status: AssetStatus; error?: string };

export type Stage = "PENDING" | "ANALYZING" | "GENERATING_IMAGE" | "IMAGE_READY" | "COMPLETED" | "FAILED";

export type GenerationView = {
  id: string;
  code: string;
  createdAt: string;
  ingredientIds: string[];
  stage: Stage;
  assets: Record<AssetKey, AssetState>;
  profile?: Profile;
  urls: Partial<Record<"image" | "mood" | "model3d", string>>;
};

/** 개별 자산 상태에서 전체 단계를 유도한다. 끝나지 않은 작업은 COMPLETED가 될 수 없다. */
export function deriveStage(a: Record<AssetKey, AssetState>): Stage {
  if (a.text.status === "failed" || a.image.status === "failed") return "FAILED";
  if (a.text.status !== "succeeded") return a.text.status === "running" ? "ANALYZING" : "PENDING";
  if (a.image.status !== "succeeded") return "GENERATING_IMAGE";
  const rest = [a.model3d.status, a.mood.status];
  if (rest.every((s) => s === "succeeded")) return "COMPLETED";
  return "IMAGE_READY";
}

export const isSettled = (v: GenerationView) =>
  v.stage === "FAILED" || ASSETS.every((k) => v.assets[k].status === "succeeded" || v.assets[k].status === "failed");
