import { z } from "zod";

/**
 * 식물 10종 × 향료 5종 정본 카탈로그. 서버·클라이언트 공용.
 * 모든 명칭·설명은 BRAND_CONCEPT.md의 후보 데이터이며 확정되지 않았다(status: "candidate").
 * 영문 향료명과 서술은 개발용 후보로 작성했다.
 */

export type PlantForm =
  | "crystal" | "fluid" | "alloy" | "mist" | "lumen"
  | "resin" | "veil" | "filament" | "porous" | "orbit";

export type Ingredient = {
  id: string;
  plantId: string;
  nameKo: string;
  nameEn: string;
  keywords: string[];
  description: string;
};

export type Plant = {
  id: string;
  code: string;
  nameEn: string;
  nameKo: string;
  trait: string;
  growth: string;
  color: string;
  form: PlantForm;
  /** 3D 모델 public/models/plants/<model>.glb. 원본 이미지 assets/plants/ 와 1:1 (매칭은 후보) */
  model: string;
  ingredients: Ingredient[];
};

type Raw = Omit<Plant, "ingredients"> & {
  ingredients: [nameKo: string, nameEn: string, keywords: string, description: string][];
};

const raw: Raw[] = [
  {
    id: "frost", code: "FB-01", nameEn: "Frost Bloom", nameKo: "얼음꽃", form: "crystal", color: "#9fd8ff", model: "ice",
    trait: "결정화 조직",
    growth: "차가운 수분을 끌어모아 꽃잎의 가장자리부터 결정으로 굳어 간다. 자랄수록 투명한 면이 늘어나며 빛을 날카롭게 나눈다.",
    ingredients: [
      ["서리 결정", "Rime Crystal", "청량한·선명한·건조한", "새벽 유리창에 맺힌 서리처럼 얇고 차가운 첫인상을 남긴다."],
      ["빙하 파편", "Glacier Shard", "깊은·차가운·미네랄", "오래 눌린 얼음의 단단함과 바위에 스민 듯한 광물감을 품는다."],
      ["동결 수액", "Frozen Sap", "맑은·은은한·녹색", "얼어붙은 줄기 속 수액이 천천히 녹으며 풋풋한 기운을 흘린다."],
      ["결정 포자", "Crystal Spore", "가벼운·반짝이는·투명한", "공기 중에 흩어진 미세 결정이 피부 위에서 잘게 부서지는 인상."],
      ["설빙 조직", "Snowice Tissue", "부드러운·하얀·고요한", "눈이 덮인 조직처럼 차갑지만 촉감은 포근하게 가라앉는다."],
    ],
  },
  {
    id: "fluid", code: "FB-02", nameEn: "Fluid Bloom", nameKo: "액체꽃", form: "fluid", color: "#5fb7c9", model: "water",
    trait: "유동하는 조직",
    growth: "형태를 고정하지 않고 흐르며 자란다. 꽃잎은 표면장력으로만 모양을 유지하고, 닿는 빛에 따라 굴절이 끊임없이 바뀐다.",
    ingredients: [
      ["유동 수액", "Flowing Sap", "촉촉한·유연한·맑은", "멈추지 않고 흐르는 수액처럼 피부 위를 매끄럽게 미끄러진다."],
      ["수막", "Water Film", "얇은·투명한·시원한", "물 위에 펼쳐진 얇은 막처럼 가볍고 깨끗한 막을 남긴다."],
      ["심층 액체", "Abyssal Liquid", "깊은·어두운·차분한", "빛이 닿지 않는 깊이의 물처럼 묵직하고 고요하게 가라앉는다."],
      ["응축 방울", "Condensed Droplet", "또렷한·작은·반짝이는", "차가운 표면에 맺힌 물방울처럼 작지만 선명한 포인트가 된다."],
      ["유동 핵", "Fluid Core", "둥근·감싸는·부드러운", "흐름의 중심에서 모든 결을 하나로 감싸 안는 둥근 인상."],
    ],
  },
  {
    id: "alloy", code: "FB-03", nameEn: "Alloy Bloom", nameKo: "금속꽃", form: "alloy", color: "#c9c2b8", model: "metal",
    trait: "광물성 조직",
    growth: "토양의 광물을 흡수해 잎맥에 금속을 쌓는다. 성장한 개체는 무광의 꽃잎과 거울 같은 맥이 대비를 이룬다.",
    ingredients: [
      ["은맥", "Silver Vein", "차가운·정제된·빛나는", "꽃잎을 가르는 은빛 맥처럼 가늘고 정확한 금속성의 선."],
      ["광물 분말", "Mineral Powder", "건조한·고운·회색", "곱게 갈린 광물 가루처럼 건조하고 단정한 잔향을 남긴다."],
      ["금속 수액", "Metallic Sap", "매끈한·서늘한·묵직한", "녹은 금속처럼 무게감 있게 흐르다가 서늘하게 굳는다."],
      ["합금 조직", "Alloy Tissue", "단단한·층진·구조적", "여러 금속이 겹친 조직처럼 단단한 골격을 만든다."],
      ["산화 결정", "Oxide Crystal", "녹슨·따뜻한·거친", "공기에 닿아 변색된 결정처럼 거칠고 따뜻한 금속의 끝맛."],
    ],
  },
  {
    id: "mist", code: "FB-04", nameEn: "Mist Bloom", nameKo: "안개꽃", form: "mist", color: "#b8b4ff", model: "smoke",
    trait: "입자로 분해·결합",
    growth: "꽃의 경계가 입자로 흩어졌다가 다시 모인다. 습도에 따라 형태가 짙어지거나 거의 사라진다.",
    ingredients: [
      ["백색 증기", "White Vapor", "가벼운·하얀·포근한", "따뜻한 증기처럼 피어올라 주변을 하얗게 감싼다."],
      ["안개 포자", "Mist Spore", "흐릿한·떠도는·은은한", "안개 속을 떠도는 포자처럼 경계 없이 번져 나간다."],
      ["응결 입자", "Condensed Particle", "촉촉한·작은·맑은", "안개가 맺혀 만든 작은 입자처럼 맑은 수분감을 준다."],
      ["잔류 기체", "Residual Gas", "희미한·투명한·여운", "사라진 뒤에도 공간에 남는 기체처럼 희미하게 오래 머문다."],
      ["부유 수분", "Floating Moisture", "습윤한·부드러운·시원한", "공기 중에 떠 있는 수분처럼 숨결을 촉촉하게 적신다."],
    ],
  },
  {
    id: "lumen", code: "FB-05", nameEn: "Lumen Bloom", nameKo: "발광꽃", form: "lumen", color: "#a99bff", model: "electric",
    trait: "빛 흡수·방출",
    growth: "낮에는 빛을 흡수해 조직에 저장하고, 어두워지면 중심부터 천천히 빛을 내보낸다.",
    ingredients: [
      ["발광 수액", "Luminous Sap", "밝은·생기있는·녹색", "빛을 머금은 수액처럼 생기 있게 반짝이는 첫인상."],
      ["잔광 입자", "Afterglow Particle", "은은한·따뜻한·여운", "빛이 꺼진 뒤 남는 잔광처럼 부드럽게 사그라든다."],
      ["광원 핵", "Light Core", "선명한·중심의·뜨거운", "꽃의 중심에서 타오르는 광원처럼 또렷한 존재감을 만든다."],
      ["빛의 조직", "Tissue of Light", "투명한·섬세한·밝은", "빛이 짜 넣은 조직처럼 가볍고 맑은 결을 펼친다."],
      ["발광 포자", "Luminous Spore", "반짝이는·흩어지는·경쾌한", "어둠 속에 흩어지는 빛 포자처럼 경쾌하게 번진다."],
    ],
  },
  {
    id: "resin", code: "FB-06", nameEn: "Resin Bloom", nameKo: "수지꽃", form: "resin", color: "#ff8a4a", model: "fire",
    trait: "점성 물질의 응축",
    growth: "상처 난 조직에서 흘러나온 수지가 굳으며 새로운 꽃잎이 된다. 오래된 개체일수록 색이 깊어진다.",
    ingredients: [
      ["앰버 수지", "Amber Resin", "따뜻한·달콤한·깊은", "오래 굳은 호박처럼 따뜻하고 달콤한 깊이를 지닌다."],
      ["응축 수액", "Condensed Sap", "진한·끈적한·풍부한", "농축된 수액처럼 진하게 피부에 달라붙는다."],
      ["수지 결정", "Resin Crystal", "투명한·단단한·따뜻한", "굳은 수지 결정처럼 투명하면서도 온기를 품는다."],
      ["점성 조직", "Viscous Tissue", "느린·부드러운·묵직한", "천천히 늘어지는 조직처럼 느리고 무게감 있게 퍼진다."],
      ["내부 수액", "Inner Sap", "은밀한·따스한·나무", "줄기 깊은 곳의 수액처럼 은밀하고 나무 같은 따스함."],
    ],
  },
  {
    id: "veil", code: "FB-07", nameEn: "Veil Bloom", nameKo: "막질꽃", form: "veil", color: "#e6ecff", model: "clear",
    trait: "얇은 반투명 조직",
    growth: "수십 겹의 얇은 막이 겹쳐 꽃을 이룬다. 보는 각도에 따라 막 사이의 간섭색이 달라진다.",
    ingredients: [
      ["투과막", "Transmissive Membrane", "얇은·맑은·가벼운", "빛이 그대로 통과하는 막처럼 투명하고 가볍다."],
      ["반사 조직", "Reflective Tissue", "매끈한·은빛·차가운", "빛을 되돌려 보내는 조직처럼 매끈하고 서늘하다."],
      ["오로라 수액", "Aurora Sap", "변화하는·몽환적인·다채로운", "흐르며 색이 바뀌는 수액처럼 몽환적인 여운을 남긴다."],
      ["미세 필름", "Micro Film", "섬세한·매끄러운·깨끗한", "피부 위에 얇게 씌워지는 필름처럼 깨끗하게 마무리된다."],
      ["박막 포자", "Thin-film Spore", "가벼운·흩날리는·투명한", "얇은 막으로 싸인 포자처럼 흩날리며 투명하게 사라진다."],
    ],
  },
  {
    id: "filament", code: "FB-08", nameEn: "Filament Bloom", nameKo: "섬유꽃", form: "filament", color: "#e7b8ff", model: "silk",
    trait: "미세 섬유의 결합",
    growth: "수천 가닥의 미세 섬유가 서로 엮이며 자란다. 바람이 불면 섬유 끝이 풀렸다가 다시 감긴다.",
    ingredients: [
      ["실크 섬유", "Silk Fiber", "부드러운·매끈한·포근한", "실크처럼 매끄럽게 감기며 포근한 촉감을 남긴다."],
      ["백색 꽃가루", "White Pollen", "가루같은·하얀·달콤한", "하얀 꽃가루처럼 보드랍고 은은하게 달콤하다."],
      ["미세 실선", "Micro Thread", "섬세한·가는·정돈된", "가늘게 뽑힌 실선처럼 섬세하고 정돈된 결을 만든다."],
      ["섬유 수액", "Fiber Sap", "맑은·풋풋한·유연한", "섬유 사이를 적시는 수액처럼 풋풋하고 유연하다."],
      ["연질 조직", "Soft Tissue", "포근한·따뜻한·부드러운", "손끝에 닿는 연한 조직처럼 따뜻하게 감싼다."],
    ],
  },
  {
    id: "porous", code: "FB-09", nameEn: "Porous Bloom", nameKo: "공극꽃", form: "porous", color: "#ffb8e0", model: "gel",
    trait: "다공성 조직",
    growth: "조직 곳곳에 미세한 구멍을 열어 공기와 습기를 머금는다. 구멍의 크기는 개체가 자란 환경을 기록한다.",
    ingredients: [
      ["다공성 분말", "Porous Powder", "건조한·가벼운·흙빛", "구멍이 많은 가루처럼 건조하고 가볍게 흩어진다."],
      ["흡착 조직", "Adsorbent Tissue", "차분한·흡수하는·무광", "주변의 향을 끌어당기는 조직처럼 차분하게 정리한다."],
      ["심층 광물", "Deep Mineral", "묵직한·차가운·돌", "깊은 땅속 광물처럼 묵직하고 서늘한 바닥을 깐다."],
      ["공극 수액", "Pore Sap", "촉촉한·스며드는·은은한", "작은 구멍 사이로 스며드는 수액처럼 은은하게 번진다."],
      ["잔류 입자", "Residual Particle", "미세한·건조한·여운", "조직에 남은 미세 입자처럼 건조한 여운을 길게 끈다."],
    ],
  },
  {
    id: "orbit", code: "FB-10", nameEn: "Orbit Bloom", nameKo: "부유꽃", form: "orbit", color: "#e8e4ff", model: "glass",
    trait: "분리 조직의 부유",
    growth: "꽃잎이 줄기에서 떨어져 중심핵 주위를 떠돈다. 각 조직은 일정한 궤도를 유지하며 천천히 회전한다.",
    ingredients: [
      ["부유 포자", "Floating Spore", "가벼운·떠도는·맑은", "중력을 잊은 포자처럼 가볍게 떠다닌다."],
      ["궤도 입자", "Orbital Particle", "리듬있는·반복되는·선명한", "일정한 궤도를 도는 입자처럼 리듬감 있게 되돌아온다."],
      ["중심핵", "Central Core", "단단한·집중된·깊은", "모든 궤도의 중심처럼 단단하고 집중된 인상을 만든다."],
      ["부유 조직", "Floating Tissue", "부드러운·느린·투명한", "천천히 떠도는 조직처럼 부드럽고 느리게 움직인다."],
      ["미세 파편", "Micro Fragment", "날카로운·작은·반짝이는", "떠도는 작은 파편처럼 작지만 날카롭게 반짝인다."],
    ],
  },
];

export const PLANTS: Plant[] = raw.map((p) => ({
  ...p,
  ingredients: p.ingredients.map(([nameKo, nameEn, keywords, description], i) => ({
    id: `${p.id}-0${i + 1}`,
    plantId: p.id,
    nameKo,
    nameEn,
    keywords: keywords.split("·"),
    description,
  })),
}));

export const CATALOG_STATUS = "candidate" as const;

export const INGREDIENTS: Ingredient[] = PLANTS.flatMap((p) => p.ingredients);
const ingredientById = new Map(INGREDIENTS.map((i) => [i.id, i]));
const plantById = new Map(PLANTS.map((p) => [p.id, p]));

export const getPlant = (id: string) => plantById.get(id);
export const getIngredient = (id: string) => ingredientById.get(id);

export const INGREDIENT_IDS = INGREDIENTS.map((i) => i.id) as [string, ...string[]];

/** 1~50종, 중복 없음, 정본에 존재하는 ID만 허용 (R05). */
export const selectionSchema = z
  .array(z.enum(INGREDIENT_IDS))
  .min(1)
  .max(INGREDIENTS.length)
  .refine((ids) => new Set(ids).size === ids.length, "중복된 향료 ID");
