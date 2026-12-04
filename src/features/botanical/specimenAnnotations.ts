import type { PlantForm } from "@/data/catalog";

type Annotation = {
  point: [number, number, number];
  side: "left" | "right";
  vertical: number;
  inset: number;
};

// Each entry follows the ingredient order. Points are surface hits on the corresponding GLB in model coordinates.
export const specimenAnnotations: Record<PlantForm, readonly Annotation[]> = {
  crystal: [
    { point: [-0.439, 3.094, -0.506], side: "left", vertical: 23, inset: 5 },
    { point: [0.554, 2.712, 0.154], side: "right", vertical: 11, inset: 10 },
    { point: [0.361, 2.038, 0.617], side: "right", vertical: 81, inset: 3 },
    { point: [-0.526, 1.587, -0.252], side: "left", vertical: 69, inset: 19 },
    { point: [0.01, 2.326, 0.345], side: "right", vertical: 46, inset: 20 },
  ],
  fluid: [
    { point: [-1.052, 2.677, 0.178], side: "left", vertical: 20, inset: 13 },
    { point: [0.202, 3.222, -0.066], side: "right", vertical: 12, inset: 4 },
    { point: [0.849, 2.409, -0.292], side: "right", vertical: 44, inset: 16 },
    { point: [-0.27, 1.626, -0.01], side: "left", vertical: 70, inset: 2 },
    { point: [0.038, 2.19, 0.626], side: "right", vertical: 78, inset: 23 },
  ],
  alloy: [
    { point: [-0.836, 2.685, 0.432], side: "left", vertical: 20, inset: 4 },
    { point: [-0.125, 2.759, 0.031], side: "right", vertical: 46, inset: 22 },
    { point: [0.798, 2.984, -0.386], side: "right", vertical: 12, inset: 11 },
    { point: [-0.071, 1.74, 0.121], side: "left", vertical: 71, inset: 13 },
    { point: [0.029, 2.486, 0.532], side: "right", vertical: 79, inset: 3 },
  ],
  lumen: [
    { point: [0.31, 3.438, -0.357], side: "right", vertical: 10, inset: 6 },
    { point: [-0.03, 0.995, 0.133], side: "left", vertical: 75, inset: 10 },
    { point: [-0.498, 2.007, 0.686], side: "left", vertical: 27, inset: 19 },
    { point: [0.496, 1.869, 0.444], side: "right", vertical: 81, inset: 18 },
    { point: [0.032, 2.086, -0.093], side: "right", vertical: 47, inset: 3 },
  ],
  mist: [
    { point: [-0.404, 3.173, -0.26], side: "left", vertical: 20, inset: 8 },
    { point: [0.874, 2.82, 0.453], side: "right", vertical: 11, inset: 18 },
    { point: [0.336, 2.553, 0.193], side: "right", vertical: 45, inset: 4 },
    { point: [-0.69, 2.141, 0.286], side: "left", vertical: 70, inset: 16 },
    { point: [0.01, 2.096, 0.602], side: "right", vertical: 79, inset: 12 },
  ],
  porous: [
    { point: [-0.328, 2.559, 0.136], side: "left", vertical: 23, inset: 18 },
    { point: [1.189, 3.079, 0.237], side: "right", vertical: 11, inset: 8 },
    { point: [0.44, 2.332, 0.146], side: "right", vertical: 45, inset: 20 },
    { point: [-0.452, 1.932, 0.236], side: "left", vertical: 70, inset: 5 },
    { point: [0, 2.075, 0.176], side: "right", vertical: 81, inset: 3 },
  ],
  resin: [
    { point: [-0.755, 2.623, 0.445], side: "left", vertical: 21, inset: 7 },
    { point: [0.894, 2.024, 0.738], side: "right", vertical: 81, inset: 8 },
    { point: [0.619, 2.571, 0.632], side: "right", vertical: 11, inset: 21 },
    { point: [-0.331, 2.069, 0.989], side: "left", vertical: 69, inset: 16 },
    { point: [0.028, 2.347, 0.68], side: "right", vertical: 46, inset: 4 },
  ],
  filament: [
    { point: [0.464, 3.449, -0.508], side: "right", vertical: 10, inset: 20 },
    { point: [-1.093, 2.742, -0.156], side: "left", vertical: 21, inset: 4 },
    { point: [-0.544, 2.297, 0.596], side: "left", vertical: 71, inset: 15 },
    { point: [0.488, 1.75, -0.007], side: "right", vertical: 80, inset: 9 },
    { point: [0.06, 2.109, 0.318], side: "right", vertical: 45, inset: 4 },
  ],
  veil: [
    { point: [-0.735, 3.085, -0.196], side: "left", vertical: 24, inset: 14 },
    { point: [0.722, 1.889, 0.428], side: "right", vertical: 80, inset: 20 },
    { point: [0.236, 2.63, 0.144], side: "right", vertical: 11, inset: 4 },
    { point: [-0.49, 1.981, 0.266], side: "left", vertical: 70, inset: 6 },
    { point: [-0.031, 2.239, 0.158], side: "right", vertical: 46, inset: 12 },
  ],
  orbit: [
    { point: [-0.523, 2.504, -0.146], side: "left", vertical: 22, inset: 7 },
    { point: [0.922, 1.988, 0.029], side: "right", vertical: 80, inset: 16 },
    { point: [0.603, 3.025, 0.307], side: "right", vertical: 11, inset: 4 },
    { point: [-0.121, 1.62, 0.164], side: "left", vertical: 73, inset: 17 },
    { point: [0.426, 2.78, 0.392], side: "right", vertical: 46, inset: 11 },
  ],
};
