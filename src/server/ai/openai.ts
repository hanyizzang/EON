import "server-only";
import OpenAI, { toFile } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { getIngredient, getPlant } from "@/data/catalog";
import { profileSchema, type Profile } from "@/lib/generation";
import { MODELS, env } from "@/server/env";

let client: OpenAI | null = null;
const openai = () => (client ??= new OpenAI({ apiKey: env("OPENAI_API_KEY"), timeout: 120_000, maxRetries: 0 }));

const SYSTEM = `당신은 가상의 미래 식물 연구소의 조향 해석가다. 사용자가 고른 가상 향료들의 서술형 특성을 읽고
하나의 조화로운 향수의 인상과 향수병 조형을 제안한다.
- 향료가 서로 상충해도 전체로서 조화로운 인상을 서술한다.
- 실제 냄새, 조향 공식, 비율, 농도, 수치 점수를 만들지 않는다. 실제 조향을 검증했다고 주장하지 않는다.
- 향수병은 공통 템플릿을 따르지 않는 유니크한 조형이되, 향수 제품임을 알아볼 수 있어야 한다.
- bottlePrompt/moodPrompt는 영어로, 브랜드 로고나 글자를 넣지 않는다.`;

export async function analyzeBlend(ingredientIds: string[]): Promise<Profile> {
  // 클라이언트가 보낸 설명은 신뢰하지 않고 정본 카탈로그에서 읽는다.
  const lines = ingredientIds.map((id) => {
    const ing = getIngredient(id)!;
    const plant = getPlant(ing.plantId)!;
    return `- ${ing.nameEn} (${ing.nameKo}) / 출처: ${plant.nameEn} — ${plant.trait} / ${ing.keywords.join(", ")} / ${ing.description}`;
  });
  const res = await openai().responses.parse({
    model: MODELS.text,
    instructions: SYSTEM,
    input: `선택된 향료 ${ingredientIds.length}종:\n${lines.join("\n")}`,
    text: { format: zodTextFormat(profileSchema, "scent_profile") },
  });
  if (!res.output_parsed) throw new Error("향 프로파일 구조화 응답을 받지 못했습니다.");
  return res.output_parsed;
}

const BOTTLE_FRAME =
  "Single perfume bottle product photograph, the entire silhouette fully visible and centered, nothing occluding it, " +
  "three-quarter front view, plain seamless dark charcoal studio background, soft controlled studio lighting, " +
  "no text, no logo, no label typography, no hands, no props, high detail.";

async function firstImage(res: OpenAI.ImagesResponse): Promise<Uint8Array> {
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("이미지 데이터가 비어 있습니다.");
  return new Uint8Array(Buffer.from(b64, "base64"));
}

export async function generateBottle(profile: Profile): Promise<Uint8Array> {
  const res = await openai().images.generate({
    model: MODELS.image,
    prompt: `${BOTTLE_FRAME}\nBottle design: ${profile.bottlePrompt}\nSilhouette: ${profile.designConcept.silhouette}. Material: ${profile.designConcept.material}. Surface: ${profile.designConcept.surface}.`,
    size: "1024x1024",
    quality: "high",
    output_format: "png",
    background: "opaque",
  });
  return firstImage(res);
}

/** 원본 향수병 이미지를 참조해 동일 디자인 중심의 개인화 무드컷 생성. */
export async function generateMood(bottle: Uint8Array, profile: Profile): Promise<Uint8Array> {
  const res = await openai().images.edit({
    model: MODELS.image,
    image: await toFile(bottle, "bottle.png", { type: "image/png" }),
    prompt:
      `Keep the exact same perfume bottle design from the reference image. Place it in this scene: ${profile.moodPrompt}. ` +
      `Mood: ${profile.designConcept.mood}. Cinematic, dark, refined futuristic botanical laboratory aesthetic. No text, no logo.`,
    size: "1536x1024",
    quality: "high",
    output_format: "png",
  });
  return firstImage(res);
}
