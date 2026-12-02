// Source regions come from the full-size PNGs listed in the supplied manifest.
// Atlas regions locate their feathered alpha masks; the original image supplies matching color.
export const flowerLayerMasks = { width: 1536, height: 768 };

type FlowerLayer = {
  name: string;
  region: readonly [number, number, number, number];
  mask: readonly [number, number, number, number];
  root: readonly [number, number];
  tip: readonly [number, number];
  strength: number;
  delay: number;
};

export const flowerLayers: readonly FlowerLayer[] = [
  { name: "petal_back_left_upper", region: [241,247,492,313], mask: [2,2,246,157], root: [701,611], tip: [285,335], strength: 16.9, delay: 0.1 },
  { name: "petal_back_top", region: [642,128,310,476], mask: [386,2,155,238], root: [780,596], tip: [793,166], strength: 18.2, delay: -0.12 },
  { name: "petal_back_right", region: [784,272,338,423], mask: [770,2,169,212], root: [975,539], tip: [1050,351], strength: 14.3, delay: 0.25 },
  { name: "petal_back_left_lower", region: [101,558,537,451], mask: [1154,2,269,226], root: [601,743], tip: [175,732], strength: 15.6, delay: 0.18 },
  { name: "petal_center_underside", region: [498,624,300,422], mask: [2,258,150,211], root: [646,788], tip: [575,990], strength: 9.8, delay: 0.32 },
  { name: "petal_front_left_ribbon", region: [0,666,756,377], mask: [386,258,378,189], root: [732,764], tip: [37,1005], strength: 18.9, delay: -0.06 },
  { name: "stamen_left", region: [366,519,377,237], mask: [770,258,189,119], root: [681,719], tip: [425,615], strength: 5.2, delay: 0.35 },
  { name: "stamen_center", region: [484,445,316,308], mask: [1154,258,158,154], root: [714,704], tip: [625,494], strength: 4.6, delay: 0.4 },
  { name: "stamen_right", region: [601,396,233,298], mask: [2,514,117,149], root: [780,636], tip: [787,445], strength: 4.3, delay: 0.46 },
  { name: "petal_front_right_curl", region: [638,417,484,501], mask: [386,514,242,251], root: [778,807], tip: [1053,515], strength: 14.3, delay: 0.03 },
  { name: "petal_front_right_lower", region: [692,737,430,380], mask: [770,514,215,190], root: [844,825], tip: [1082,980], strength: 11.7, delay: 0.12 },
];
