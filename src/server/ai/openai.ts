import "server-only";
import OpenAI, { toFile } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { getIngredient, getPlant } from "@/data/catalog";
import { blendEssenceCopy, blendPlantCopy } from "@/features/blend/blendLibraryCopy";
import { profileSchema, type Profile } from "@/lib/generation";
import { MODELS, env } from "@/server/env";

let client: OpenAI | null = null;
const openai = () => (client ??= new OpenAI({ apiKey: env("OPENAI_API_KEY"), timeout: 120_000, maxRetries: 0 }));

const SYSTEM = `당신은 가상의 미래 식물 연구소의 조향 해석가이자 하이엔드 향수병 디자이너다. 사용자가 고른 가상 향료들의 서술형 특성을 읽고
하나의 조화로운 향수의 인상과 향수병 디자인을 제안한다.
- 향료가 서로 상충해도 전체로서 조화로운 인상을 서술한다.
- 실제 냄새, 조향 공식, 비율, 농도, 수치 점수를 만들지 않는다. 실제 조향을 검증했다고 주장하지 않는다.

향수병 디자인 언어:
- 액체를 담은 맑고 두꺼운 크리스털 몸체(core) 하나와, 그 몸체를 감싸며 피어올라 넥·캡으로 이어지는 꽃잎 같은 조형(bloomWrap) 하나로 이루어진다. 한 번의 우아한 몸짓처럼 끊김 없이 흐르는 곡면, 균형 잡힌 비대칭.
- 향료의 출처 식물(미래의 꽃)이 디자인의 주인공이다. 주 식물의 소재 언어가 bloomWrap 자체가 되고, 보조 식물은 같은 몸짓 안의 안쪽 꽃잎 겹, 유리 속 내포물, 가장자리 마감으로 들어간다(secondaryDetail).
- 각 향료의 노트는 액체 색, 꽃잎 안쪽의 미세한 결이나 내포물, 캡 마감처럼 작고 분명한 요소 하나로 보이게 한다. 어떤 향료도 빠뜨리지 않고 ingredientMapping에 향료마다 한 줄로 밝힌다. ingredientMapping은 결과 페이지에 그대로 보이는 한국어 문장이므로 core·bloomWrap 같은 필드 이름이나 영어 설계 용어를 쓰지 않는다.
- 색은 맑고 빛나는 한 가지 주조색에 포인트 색은 최대 하나. 칙칙하거나 탁한 색, 여러 색이 섞인 무지개 그라데이션은 쓰지 않는다.
- 장식을 덧붙이지 않는다. 사실적인 꽃·과일·잎을 올리지 않고, 떠다니는 입자나 몸체 밖으로 튀어나온 철사·덩굴도 쓰지 않는다. 병 몸체를 관통하는 구멍은 만들지 않는다.
- 입력의 꽃 피어남 방식(bloom gesture)을 bloomWrap의 출발점으로 삼는다.
- 향수 이름(name)은 입력에 주어진 첫 글자로 시작하는 짧고 부드러운 영어풍 조어 한 단어로 짓는다.
- bottleDesign의 영어 필드와 moodPrompt는 영어로, 브랜드 로고나 글자를 넣지 않는다.`;

/** 식물별 소재 언어. 주 식물은 bloomWrap, 보조 식물은 secondaryDetail의 재료가 된다. */
const PLANT_MATERIAL: Record<string, string> = {
  frost: "faceted ice-clear crystal petals with sharp prismatic facets and delicate frost-vein inclusions",
  fluid: "molten clear glass petals that look like liquid caught mid-pour, perfectly smooth and wave-like",
  alloy: "mirror-polished metal petal band, chrome or rose-metal, with fine silver vein lines",
  mist: "frosted satin translucent petals fading into a soft hazy gradient",
  lumen: "glass petals with a warm light-catching core and dichroic edges that flash color",
  resin: "thick honey-amber resin-like glass petals with soft rounded viscous edges",
  veil: "ultra-thin layered membrane petals with an iridescent aurora sheen",
  filament: "satin petals with fine silk-thread lines drawn inside the glass",
  porous: "petals with a delicate micro-porous mineral texture and a soft matte stone finish",
  orbit: "petal segments spaced in a spiral around the body, each attached at one point as if drifting",
};

const BLOOM_GESTURES = [
  "a single wide petal spiraling up around the body and curling into a calla-lily cap",
  "two ribbon petals crossing diagonally around the body",
  "petals opening at the neck like a lotus, cradling the cap",
  "a petal sweeping up from the base on one side and folding over the shoulder",
  "layered petals cradling the body from below like a calyx",
  "a twisting petal ribbon that becomes the neck itself",
  "crystal petals bursting upward at the shoulder in a crown",
  "a soft petal fold wrapping half of the body like a veil",
];

const NAME_INITIALS = "ACDEILMNORS";

function seed(ids: string[]): number {
  let h = 0;
  for (const c of [...ids].sort().join(",")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** 카탈로그에 있는 ID만 사용한다. 프롬프트에는 EON 향료 데이터(향료명·노트·설명)를 쓴다. */
export async function analyzeBlend(ingredientIds: string[]): Promise<Profile> {
  const plantCount = new Map<string, number>();
  const lines = ingredientIds.flatMap((id) => {
    const ing = getIngredient(id);
    if (!ing) return [];
    const plant = getPlant(ing.plantId)!;
    plantCount.set(plant.id, (plantCount.get(plant.id) ?? 0) + 1);
    const copy = blendEssenceCopy[id];
    const plantName = `${blendPlantCopy[plant.id]?.nameEn ?? plant.nameEn} (${plant.trait})`;
    return copy
      ? [`- ${copy.nameEn} (노트: ${copy.note}) / 출처 식물: ${plantName} / ${copy.description}`]
      : [`- ${ing.nameEn} (${ing.nameKo}) / 출처 식물: ${plantName} / ${ing.description}`];
  });
  if (!lines.length) throw new Error("선택한 향료를 찾을 수 없습니다.");
  // 향료 수가 가장 많은 식물이 주 식물. 동률이면 먼저 고른 식물.
  const [main, ...secondary] = [...plantCount.keys()].sort((a, b) => plantCount.get(b)! - plantCount.get(a)!);
  const plantLine = (id: string) => `${blendPlantCopy[id]?.nameEn ?? getPlant(id)!.nameEn}: ${PLANT_MATERIAL[id]}`;
  const h = seed(ingredientIds);
  const res = await openai().responses.parse({
    model: MODELS.text,
    instructions: SYSTEM,
    input: [
      `주 식물 소재(bloomWrap): ${plantLine(main)}`,
      secondary.length ? `보조 식물 소재(secondaryDetail):\n${secondary.map((id) => `- ${plantLine(id)}`).join("\n")}` : "보조 식물 없음",
      `꽃 피어남 방식(bloom gesture): ${BLOOM_GESTURES[h % BLOOM_GESTURES.length]}`,
      `이름 첫 글자: ${NAME_INITIALS[h % NAME_INITIALS.length]}`,
      `선택된 향료 ${lines.length}종:\n${lines.join("\n")}`,
    ].join("\n"),
    text: { format: zodTextFormat(profileSchema, "scent_profile") },
  });
  if (!res.output_parsed) throw new Error("향 프로파일 구조화 응답을 받지 못했습니다.");
  return res.output_parsed;
}

async function firstImage(res: OpenAI.ImagesResponse): Promise<Uint8Array> {
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("이미지 데이터가 비어 있습니다.");
  return new Uint8Array(Buffer.from(b64, "base64"));
}

function bottlePrompt({ bottleDesign: d }: Profile): string {
  if (!d) throw new Error("이전 형식의 향 프로파일입니다. 새로 생성해 주세요.");
  return (
    "Luxury perfume product photograph of a real, manufactured high-end perfume bottle. " +
    `Body: ${d.core} Bloom: ${d.bloomWrap} Detail: ${d.secondaryDetail} Cap: ${d.cap} ` +
    `Colorway: ${d.colorway}; clean, luminous, refined. ` +
    "One elegant sculptural gesture like a blooming petal, seamless continuous surfaces, balanced asymmetry, impeccable finish. " +
    "Clean high-key studio: seamless very light gray backdrop, soft large key light, crisp specular highlights, " +
    "refracted light caustics and streaks on the glossy floor. Three-quarter view, entire bottle centered with margin. " +
    "Photorealistic glass and metal. No text, no logo, no label, no hands, no holes through the body."
  );
}

export async function generateBottle(profile: Profile): Promise<Uint8Array> {
  const res = await openai().images.generate({
    model: MODELS.image,
    prompt: bottlePrompt(profile),
    size: "1024x1024",
    quality: "high",
    output_format: "png",
    background: "opaque",
  });
  return firstImage(res);
}

const SHAPE_REFERENCE =
  "Shape reference render of the exact same perfume bottle as in the reference image, made for 3D reconstruction. " +
  "Keep the identical silhouette, proportions, cap, neck, base and every structural detail; do not redesign anything. " +
  "Render it as one fully solid, opaque object: replace any transparent or translucent glass and liquid with opaque matte material " +
  "of the same color, interior completely filled, no see-through areas, no holes, no refraction, no reflections of the surroundings. " +
  "Orthographic camera at the bottle's mid height, bottle upright and centered, entire object visible with generous margin, " +
  "plain flat light gray background, soft even lighting, no cast shadow, no text, no logo, no props.";

/** Meshy가 첫 장을 정면으로 쓰므로 정면을 맨 앞에 둔다. */
const SHAPE_VIEWS = [
  "View: straight-on front view, camera facing the front of the bottle.",
  "View: exact side profile, camera rotated 90 degrees to the bottle's right side.",
  "View: back view, camera rotated 180 degrees, showing the rear of the bottle.",
];

/**
 * 단일 연출 이미지는 측면·후면이 보이지 않고 투명 유리 너머 배경이 비쳐 3D 재구성에서 구멍이 생긴다.
 * 원본을 참조해 불투명 형상 참조 다각도 이미지를 만든다.
 */
export async function generateShapeViews(bottle: Uint8Array): Promise<Uint8Array[]> {
  return Promise.all(
    SHAPE_VIEWS.map(async (view) =>
      firstImage(
        await openai().images.edit({
          model: MODELS.image,
          image: await toFile(bottle, "bottle.png", { type: "image/png" }),
          prompt: `${SHAPE_REFERENCE}
${view}`,
          size: "1024x1024",
          // 형상만 잡는 참조라 사용자에게 보이지 않는다. low로 3D 대기 시간을 줄인다.
          quality: "low",
          output_format: "png",
        }),
      ),
    ),
  );
}

/** 원본 향수병 이미지를 참조해 동일 디자인 중심의 개인화 무드컷 생성. */
export async function generateMood(bottle: Uint8Array, profile: Profile): Promise<Uint8Array> {
  const res = await openai().images.edit({
    model: MODELS.image,
    image: await toFile(bottle, "bottle.png", { type: "image/png" }),
    prompt:
      `Keep the exact same perfume bottle design from the reference image. Place it in this scene: ${profile.moodPrompt}. ` +
      `Mood: ${profile.designConcept.mood}. Cinematic, dark, refined futuristic botanical laboratory aesthetic. No text, no logo.`,
    // 16:9 와이드: 결과 페이지 본문 폭(이미지+설명)에 맞춘다. gpt-image-2는 16배수 임의 해상도 지원.
    size: "2048x1152",
    quality: "high",
    output_format: "png",
  });
  return firstImage(res);
}
