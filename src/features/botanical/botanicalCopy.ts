import { PLANTS, type Ingredient, type PlantForm } from "@/data/catalog";

type EssenceCopy = [nameEn: string, nameKo: string, note: string, family: string, description: string, extraction: string];
type PlantCopy = {
  nameEn: string;
  nameKo: string;
  trait: string;
  traitEn: string;
  model: string;
  color: string;
  growth: string;
  ingredients: EssenceCopy[];
};

export type BotanicalIngredient = Ingredient & { code: string; extraction: string };

// Display copy from EON_50_Essence_Digital_Design_Library.md.
const copy: Record<PlantForm, PlantCopy> = {
  crystal: {
    nameEn: "CRYORA",
    nameKo: "크리오라",
    trait: "얼음 꽃",
    traitEn: "Ice",
    model: "ice",
    color: "#B9DAED",
    growth: "결정이 여러 방향으로 성장하며 반투명한 꽃잎을 형성하는 식물",
    ingredients: [
      ["Yuzen", "유젠", "유자", "Citrus", "유자 껍질의 상쾌한 과즙과 은은한 쌉싸름함. 맑고 활기찬 첫인상.", "초기 결정 가지"],
      ["Roselia", "로젤리아", "장미", "Floral", "이슬 맺힌 장미 꽃잎의 부드러운 향. 지나치게 진하지 않은 맑은 플로럴.", "꽃잎 표면의 응축층"],
      ["Irisia", "이리시아", "아이리스", "Floral", "파우더와 보송한 천을 연상시키는 고요한 아이리스. 은은하고 절제된 꽃향.", "교차 결정맥"],
      ["Cedaror", "세다로르", "시더우드", "Woody", "마른 시더우드 조각과 연필 깎은 나무의 드라이함. 차분하고 단정한 우디.", "두꺼운 지지 결정층"],
      ["Muscum", "머스컴", "화이트 머스크", "Musk", "세탁한 흰 셔츠처럼 깨끗하고 포근한 머스크. 피부에 밀착되는 듯 은은함.", "안정된 중심 결정핵"],
    ],
  },
  fluid: {
    nameEn: "LIQUÉA",
    nameKo: "리퀘아",
    trait: "액체 꽃",
    traitEn: "Liquid",
    model: "water",
    color: "#B9DAD9",
    growth: "표면장력과 순환 흐름으로 꽃잎을 유지하는 액체 식물",
    ingredients: [
      ["Pearel", "페어렐", "배", "Fruity", "갓 자른 배의 맑은 과즙, 신선한 풋과일의 기운과 가벼운 단맛.", "빠른 외곽 유동층"],
      ["Lycheel", "리치엘", "리치", "Fruity", "리치의 투명한 과즙과 은은한 꽃기운. 밝고 화사한 열대 과일의 달콤함.", "꽃잎 끝 얇은 액체막"],
      ["Peachel", "피첼", "복숭아", "Fruity", "잘 익은 복숭아의 달콤한 과즙과 보송한 껍질의 부드러움. 크리미한 여운.", "두꺼운 액체 곡면"],
      ["Lotusia", "로투시아", "연꽃", "Floral", "물 위에 피어난 연꽃 같은 맑고 은은한 꽃향. 차분한 수분감과 연한 그린함.", "느린 내부 수로"],
      ["Skinum", "스키넘", "스킨 머스크", "Musk", "따뜻한 피부와 깨끗한 크림을 연상시키는 밀착형 머스크. 자연스럽고 포근함.", "고밀도 유체핵"],
    ],
  },
  alloy: {
    nameEn: "MERCORA",
    nameKo: "메르코라",
    trait: "금속 꽃",
    traitEn: "Metal",
    model: "metal",
    color: "#A7AAB9",
    growth: "금속성 입자가 모여 유기적 금속 꽃잎을 만드는 식물",
    ingredients: [
      ["Juniperis", "주니페리스", "주니퍼베리", "Green/Herbal", "솔잎과 허브를 연상시키는 서늘한 주니퍼베리 향. 단맛이 적고 드라이함.", "초기 금속 입자층"],
      ["Ozonea", "오조네아", "오존 공기감", "Aquatic/Airy", "비가 내리기 전의 차갑고 투명한 공기, 약한 미네랄 수분감. 미니멀한 인상.", "입자 간 미세 간극"],
      ["Violia", "비올리아", "바이올렛", "Floral", "작은 바이올렛 꽃의 보송한 파우더리함과 연한 그린함. 섬세하고 차분함.", "얇은 금속 꽃잎막"],
      ["Pepperan", "페퍼란", "블랙페퍼", "Warm/Spicy", "갓 갈아낸 블랙페퍼의 알싸하고 드라이한 향. 선명한 향신료의 긴장감.", "금속 입자 접합부"],
      ["Santalor", "산탈로르", "샌달우드", "Woody", "매끈하게 다듬은 샌달우드의 크리미한 나무향. 따뜻하고 부드러운 안정감.", "고밀도 응집핵"],
    ],
  },
  lumen: {
    nameEn: "FLAMORA",
    nameKo: "플라모라",
    trait: "불꽃 꽃",
    traitEn: "Fire",
    model: "fire",
    color: "#E8A47D",
    growth: "에너지 흐름을 따라 위로 뻗는 발광 꽃잎으로 이루어진 식물",
    ingredients: [
      ["Mandaren", "만다렌", "만다린", "Citrus", "만다린 껍질의 달콤한 과즙과 밝은 시트러스. 활기차고 따스한 첫인상.", "꽃잎 끝 초기 발광부"],
      ["Gingran", "진그란", "생강", "Warm/Spicy", "갓 자른 생강의 산뜻한 알싸함. 시원함과 은은한 열감이 함께 느껴짐.", "열 전달 통로"],
      ["Osmanthia", "오스만시아", "오스만투스", "Floral", "살구와 복숭아를 닮은 오스만투스의 부드러운 꽃향. 벨벳 같은 따스함.", "넓게 펼쳐진 발광 꽃잎"],
      ["Cinnaman", "시나만", "시나몬", "Warm/Spicy", "시나몬 스틱의 달콤한 향신료와 포근한 열감. 깊고 풍부한 인상.", "집중 열 조직"],
      ["Vanillan", "바닐란", "바닐라", "Warm/Gourmand", "바닐라 빈과 따뜻한 크림을 연상시키는 부드러운 단향. 편안하고 둥근 여운.", "열 저장 중심핵"],
    ],
  },
  mist: {
    nameEn: "VAPORA",
    nameKo: "바포라",
    trait: "연기 꽃",
    traitEn: "Smoke",
    model: "smoke",
    color: "#C9C9D8",
    growth: "미세 입자가 확산과 응집을 반복하며 연기 형태의 꽃잎을 만드는 식물",
    ingredients: [
      ["Pomelen", "포멜렌", "포멜로", "Citrus", "포멜로의 맑고 쌉싸름한 껍질 향과 가벼운 과즙. 부드러운 청량감.", "초기 미세 입자층"],
      ["Nerolia", "네롤리아", "네롤리", "Floral", "오렌지꽃의 산뜻한 화이트 플로럴. 약한 그린함과 깨끗한 비누감.", "외곽 안개막"],
      ["Lavandia", "라반디아", "라벤더", "Floral", "라벤더 꽃의 은은한 허브감과 차분한 꽃향. 과하지 않고 정돈된 편안함.", "꽃잎 입자 응집부"],
      ["Teanis", "티아니스", "화이트 티", "Green/Herbal", "연하게 우린 화이트 티의 담백한 찻잎 향. 깨끗하고 가벼운 그린함.", "중간 밀도 입자층"],
      ["Cloudum", "클라우덤", "클라우드 머스크", "Musk", "얇은 이불과 깨끗한 면을 연상시키는 포근한 머스크. 공기처럼 부드러운 확산감.", "고밀도 응축핵"],
    ],
  },
  porous: {
    nameEn: "VITREA",
    nameKo: "비트레아",
    trait: "유리 꽃",
    traitEn: "Glass",
    model: "glass",
    color: "#CFDBE5",
    growth: "얇고 단단한 유리질 꽃잎이 겹겹이 성장하는 식물",
    ingredients: [
      ["Grapefren", "그레이프렌", "자몽", "Citrus", "자몽 껍질의 쌉싸름함과 신선한 과즙. 날렵하고 생기 있는 청량함.", "얇은 초기 유리막"],
      ["Limen", "라이멘", "라임", "Citrus", "라임 껍질과 주스의 선명한 산미, 풋잎 같은 그린함. 가볍고 날카로운 청량감.", "굴절 강한 외곽면"],
      ["Peonia", "피오니아", "작약", "Floral", "만개한 작약의 화사한 꽃잎과 은은한 과일 단맛. 밝고 로맨틱한 플로럴.", "넓은 판상 꽃잎"],
      ["Magnelia", "마그넬리아", "매그놀리아", "Floral", "목련의 풍성하고 크리미한 꽃향. 우아하고 따뜻한 화이트 플로럴.", "여러 겹 중첩 유리막"],
      ["Vetivor", "베티보르", "베티버", "Woody", "건조한 뿌리와 흙, 풀의 드라이한 향. 절제되고 성숙한 우디.", "중심 두꺼운 유리핵"],
    ],
  },
  resin: {
    nameEn: "GELORA",
    nameKo: "젤로라",
    trait: "젤 꽃",
    traitEn: "Gel",
    model: "gel",
    color: "#D8BBDD",
    growth: "수분 함량에 따라 팽창하고 다시 수축하는 탄성 젤 꽃잎을 가진 식물",
    ingredients: [
      ["Berriel", "베리엘", "믹스 베리", "Fruity", "라즈베리·딸기 과즙 같은 새콤달콤함. 선명하고 즐거운 과일향.", "초기 팽창 젤"],
      ["Melonel", "멜로넬", "멜론", "Fruity", "잘 익은 멜론의 촉촉한 과육과 맑은 단맛. 산미가 적고 부드러움.", "수분 많은 외곽 젤막"],
      ["Frezelia", "프레젤리아", "프리지아", "Floral", "프리지아 꽃의 밝고 깨끗한 플로럴. 잎사귀의 싱그러움과 연한 단맛.", "탄성 젤 꽃잎"],
      ["Lactan", "락탄", "밀크", "Warm/Soft", "미지근한 우유와 부드러운 크림의 담백한 유백색 향. 포근하고 매끈함.", "고점도 내부 젤층"],
      ["Tonkan", "톤칸", "통카빈", "Warm/Gourmand", "바닐라·아몬드·마른 건초가 겹치는 따뜻한 단향. 고소하고 깊은 인상.", "고밀도 중심 젤핵"],
    ],
  },
  filament: {
    nameEn: "SILORA",
    nameKo: "실로라",
    trait: "실크 꽃",
    traitEn: "Silk",
    model: "silk",
    color: "#DCD0CD",
    growth: "가느다란 섬유가 연결되고 직조되어 얇은 꽃잎을 만드는 식물",
    ingredients: [
      ["Basilis", "바실리스", "바질", "Green/Herbal", "막 문지른 바질 잎의 싱싱함과 살짝 달콤한 허브의 알싸함.", "섬유 끝 생장점"],
      ["Mateis", "마테이스", "마테", "Green/Herbal", "말린 마테 잎의 쌉싸름한 차향. 따뜻한 풀잎 같은 드라이함.", "성긴 외곽 섬유망"],
      ["Jasminia", "자스미니아", "재스민", "Floral", "만개한 재스민의 풍성한 화이트 플로럴과 은은한 크리미함.", "촘촘한 직조 꽃잎"],
      ["Violetia", "바이올레티아", "바이올렛", "Floral", "보송한 바이올렛 파우더와 은은한 푸른 잎. 섬세하고 조용한 꽃향.", "내부 섬유 연결부"],
      ["Cashmor", "캐시모르", "캐시미어 우드", "Woody", "따뜻한 니트와 부드러운 나무향이 겹치는 포근한 우디 머스크.", "고밀도 섬유핵"],
    ],
  },
  veil: {
    nameEn: "LUCÉA",
    nameKo: "루세아",
    trait: "투명 꽃",
    traitEn: "Clear",
    model: "clear",
    color: "#E6EEF0",
    growth: "빛을 거의 방해하지 않는 초박막 조직으로 꽃잎이 형성되는 식물",
    ingredients: [
      ["Citren", "시트렌", "시트론", "Citrus", "시트론 껍질의 맑은 산미와 연한 쌉싸름함. 투명하고 깨끗한 인상.", "최초 초박막 조직"],
      ["Verbennis", "베르베니스", "레몬 버베나", "Green/Herbal", "레몬의 산뜻함과 잎사귀의 허브 향이 함께 느껴지는 청량한 그린.", "외곽 광투과 조직"],
      ["Muguetia", "뮤게티아", "은방울꽃", "Floral", "봄의 은방울꽃처럼 깨끗하고 섬세한 화이트 플로럴. 이슬 같은 맑음.", "균일한 중심 꽃잎막"],
      ["Dewea", "듀에아", "이슬", "Aquatic/Airy", "풀잎에 맺힌 깨끗한 이슬과 서늘한 공기의 느낌. 특정 과일·꽃보다 수분감 중심.", "두 막이 맞닿는 경계층"],
      ["Linenum", "리네넘", "클린 린넨", "Musk", "햇볕에 말린 리넨의 깨끗한 비누감과 가벼운 머스크. 조용하고 편안함.", "안정된 투명 중심핵"],
    ],
  },
  orbit: {
    nameEn: "VOLTÉA",
    nameKo: "볼테아",
    trait: "전기 꽃",
    traitEn: "Electric",
    model: "electric",
    color: "#8F9DD8",
    growth: "전류와 가상 방전 경로를 따라 가느다란 발광 꽃잎이 형성되는 식물",
    ingredients: [
      ["Kumquaten", "쿰콰텐", "금귤", "Citrus", "금귤 껍질의 달콤한 시트러스에 가벼운 쌉싸름함. 발랄하고 선명함.", "초기 방전 가지"],
      ["Mintis", "민티스", "민트", "Green/Herbal", "막 딴 민트 잎의 선명한 청량감. 사탕 같은 단맛보다 푸른 허브가 중심.", "빠른 외곽 전도 경로"],
      ["Gerania", "제라니아", "제라늄", "Floral", "장미를 닮은 꽃향에 풋잎의 그린함을 더한 제라늄. 명료하고 생기 있음.", "발광 전류 꽃잎"],
      ["Cardaman", "카르다만", "카다멈", "Warm/Spicy", "카다멈의 향긋한 스파이시와 가벼운 우디함. 차갑고 따뜻한 감각이 공존.", "전류 접합부"],
      ["Amberan", "앰버란", "앰버", "Warm/Amber", "따뜻한 수지·바닐라·나무를 연상시키는 부드럽고 깊은 앰버. 편안한 여운.", "중심 고밀도 전하핵"],
    ],
  },
};

// Positions in the exhibit determine the displayed specimen codes.
const displayOrder: Record<PlantForm, number> = {
  crystal: 1,
  alloy: 2,
  mist: 3,
  resin: 4,
  porous: 5,
  lumen: 6,
  orbit: 7,
  fluid: 8,
  veil: 9,
  filament: 10,
};

export const botanicalPlantOrder = PLANTS.toSorted((a, b) => displayOrder[a.form] - displayOrder[b.form]).map((plant, position) => ({
  ...plant,
  code: `P${String(position + 1).padStart(3, "0")}`,
}));

export const botanicalPlants = botanicalPlantOrder.map((plant) => {
  const { ingredients, ...plantCopy } = copy[plant.form];

  return {
    ...plant,
    ...plantCopy,
    ingredients: plant.ingredients.map((ingredient, index): BotanicalIngredient => {
      const [nameEn, nameKo, note, family, description, extraction] = ingredients[index];
      return {
        ...ingredient,
        code: `EON-${plant.code}-E${String(index + 1).padStart(2, "0")}`,
        nameEn,
        nameKo,
        keywords: [note, family],
        description,
        extraction,
      };
    }),
  };
});

export const getBotanicalPlant = (id: string) => botanicalPlants.find((plant) => plant.id === id);
