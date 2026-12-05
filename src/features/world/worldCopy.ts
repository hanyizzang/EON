// Narration for /world. Source of truth for the worldview: docs/BRAND_CONCEPT.md "세계관".

export const CHAPTERS = [
  { id: "hall", numeral: "I", en: "The Silent Hall", ko: "배양실" },
  { id: "observe", numeral: "II", en: "Observe", ko: "관찰" },
  { id: "seed", numeral: "III", en: "The Seed", ko: "씨앗" },
  { id: "cultivate", numeral: "IV", en: "Cultivate", ko: "배양" },
  { id: "bloom", numeral: "V", en: "Bloom", ko: "개화" },
  { id: "essence", numeral: "VI", en: "Essence", ko: "향" },
  { id: "form", numeral: "VII", en: "Form", ko: "형태" },
] as const;

export const GATE = {
  label: "EON Botanical Laboratory",
  enter: "Enter",
};

export const HALL = [
  "문이 닫히자, 바깥의 소리가 사라집니다.",
  "이곳은 EON의 디지털 배양실입니다. 어둠 속에 투명한 유리 챔버가 늘어서 있습니다.",
  "빛은 그 안에서 자라는 식물만을 비춥니다. 시선은 빛을 따라 식물에 머뭅니다.",
  "이곳의 식물은 흙에 뿌리를 내리거나 물을 먹고 자라지 않습니다. EON은 얼음이 가지를 뻗고, 물이 흐르고, 금속 알갱이가 모이고, 불꽃이 흔들리는 움직임에서 식물이 자라는 방식을 찾습니다.",
  "그 움직임을 씨앗에 담아, 식물을 기릅니다.",
];

export const OBSERVE = {
  intro: [
    "모든 식물은 오래 지켜보는 일에서 시작됩니다.",
    "연구소는 한 가지 물질 앞에 오래 머물며, 그것이 어떻게 생겼는지보다 어떻게 움직이고 변하는지를 기록합니다.",
  ],
  matters: [
    { image: "ice", en: "Ice", ko: "얼음", text: "얼음은 여러 방향으로 가지를 뻗으며 자랍니다. 가지가 갈라지는 각도부터 자라기를 멈추는 순간까지, 모두 기록합니다." },
    { image: "liquid", en: "Water", ko: "물", text: "물은 흐르다가도 방울로 맺힙니다. 방울이 커지고 떨어지는 순간을 기록합니다." },
    { image: "metal", en: "Metal", ko: "금속", text: "금속 알갱이가 모여 덩어리를 이루는 모습을 지켜봅니다. 모이는 속도와 모양이 달라지는 과정을 기록합니다." },
    { image: "flame", en: "Flame", ko: "불꽃", text: "불꽃은 늘 위로 피어오릅니다. 솟고, 흔들리고, 흩어지는 그 리듬을 기록합니다." },
  ],
  outro: "기록은 오래 이어집니다. 같은 물질도 매 순간 조금씩 다르게 움직이기에, 그 안에서 되풀이되는 하나의 흐름을 찾을 때까지 지켜봅니다.",
};

export const SEED = {
  body: [
    "쌓인 기록에서 자라는 규칙을 찾아냅니다.",
    "얼음이 가지를 뻗는 각도에 따라 줄기가 갈라지고, 물방울이 맺히는 모습에 따라 꽃잎이 둥글게 말립니다.",
    "물질의 움직임을 식물이 자라는 규칙으로 옮긴 것. 이것이 EON의 디지털 씨앗입니다.",
    "씨앗에는 꽃의 모양도, 크기도, 색도 정해져 있지 않습니다. 같은 씨앗도 조건에 따라 서로 다른 식물로 자랍니다.",
  ],
  quote: "씨앗에는 모양이 없고,\n자라는 방식만 담겨 있습니다.",
};

export const CULTIVATE = {
  body: [
    "씨앗은 가상의 배양 공간에 심어집니다.",
    "연구소는 식물의 모양을 직접 정하지 않습니다. 빛의 세기와 온도, 습도를 조금씩 바꾸며 기다립니다.",
    "그 조건 안에서 씨앗은 줄기를 세우고 꽃잎을 펼칩니다.",
  ],
  conditions: [
    { en: "Light", ko: "빛", text: "빛이 강해지면 잎과 꽃잎은 얇고 투명해집니다." },
    { en: "Temperature", ko: "온도", text: "온도가 내려가면 천천히, 그리고 단단하게 자랍니다." },
    { en: "Humidity", ko: "습도", text: "습도가 높아지면 꽃잎은 둥글고 도톰하게 자랍니다." },
  ],
  outro: [
    "같은 씨앗도 조건이 바뀌면 전혀 다르게 자랍니다.",
    "너무 빨리 자라 스스로 무너지는 것도 있고, 끝내 꽃을 피우지 못하는 것도 있습니다.",
    "연구소는 그렇게 자란 식물 가운데 가장 안정적으로 꽃을 피운 하나를 표본으로 남깁니다.",
  ],
};

export const BLOOM = [
  "마침내 꽃이 피면, 연구소는 그것을 하나의 종으로 기록합니다. 지금까지 기록된 식물은 모두 10종입니다.",
  "10종의 식물은 저마다 다른 씨앗에서 자랐습니다. 얼음에서 온 꽃, 물에서 온 꽃, 금속에서 온 꽃. 각 식물의 모양에는 씨앗에 담긴 물질의 움직임이 남아 있습니다.",
];

export const ESSENCE = {
  body: [
    "한 송이 꽃 안에서도 자리마다 향이 다릅니다.",
    "막 자라난 꽃잎 끝과 가장 오래 자란 꽃의 중심은 서로 다른 시간을 지나왔기 때문입니다.",
    "식물마다 다섯 가지 향을 골라 가상의 향료로 기록합니다. 10종의 식물에 다섯 가지씩, 향료는 모두 50종입니다.",
  ],
  words: "연구소는 향을 숫자 대신 말로 기록합니다. 유자, 장미, 바닐라. 익숙한 이름을 빌려 각 향의 특징을 설명합니다.",
};

export const FORM = {
  lead: "그리고 마지막은, 당신이 완성합니다.",
  body: [
    "당신은 이 연구소에 초대된 조향사입니다. 50종의 향료 가운데 마음이 가는 것을 고르기만 하면 됩니다. 정답도, 맞춰야 할 비율도 없습니다.",
    "EON의 AI는 당신이 고른 향료를 바탕으로, 그 향에 어울리는 향수병과 장면을 이미지로 만듭니다.",
  ],
};

export const EXITS = [
  { href: "/botanical", image: "hall", kicker: "Next — I", title: "Botanical", text: "10종의 식물을 가까이에서 관찰하기" },
  { href: "/blend", image: "form", kicker: "Next — II", title: "Blend Lab", text: "50종의 향료 중 마음 가는 향 고르기" },
];
