import { z } from "zod";

/** AI 텍스트 구조화 응답(AI_PIPELINE.md). 서술형 정보만, 수치 점수 없음. */
export const profileSchema = z.object({
  name: z.string().describe("English perfume name, one short coined word"),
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

export type Step = "profile" | "image" | "model3d" | "mood";
export type StepStatus = "pending" | "running" | "succeeded" | "failed";
