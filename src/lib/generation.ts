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
  bottleDesign: z.object({
    core: z.string().describe("English, one sentence. The clear thick crystal body that holds the liquid: its rounded or faceted shape and how it sits"),
    bloomWrap: z.string().describe("English, one or two sentences. The single sculptural petal/ribbon gesture made of the main plant's material, wrapping the body and rising into the neck"),
    secondaryDetail: z.string().describe("English, one sentence. How the secondary plants appear: an inner petal layer, inclusion, edge finish or accent within the same gesture"),
    cap: z.string().describe("English, one sentence. The cap or stopper, continuing the bloom gesture"),
    colorway: z.string().describe("English. One clean luminous dominant hue plus at most one accent, and the liquid tint"),
    ingredientMapping: z.array(z.string()).describe("한국어, 사용자에게 보이는 문장. 향료마다 한 줄: 어떤 향료가 병의 어디에 어떻게 보이는지. 필드 이름 금지"),
  }),
  moodPrompt: z.string().describe("English prompt for an atmospheric campaign scene featuring the same bottle"),
});
export type Profile = z.infer<typeof profileSchema>;

export type Step = "profile" | "image" | "model3d" | "mood";
export type StepStatus = "pending" | "running" | "succeeded" | "failed";
