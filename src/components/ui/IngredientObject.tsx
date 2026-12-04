import type { Ingredient } from "@/data/catalog";
import { getPlant } from "@/data/catalog";

/**
 * PLACEHOLDER 향료 오브제 이미지. 최종 고품질 이미지(public/images/ingredients/{id}.webp)가
 * 준비되면 <img>로 교체한다. 실제 생성 결과와 혼동되지 않도록 라벨을 붙인다.
 */
export function IngredientObject({ ingredient, size = 96, showLabel = false, color }: { ingredient: Ingredient; size?: number; showLabel?: boolean; color?: string }) {
  const n = Number(ingredient.id.slice(-1));
  const c = color ?? getPlant(ingredient.plantId)!.color;
  const shapes = [
    `radial-gradient(circle at 35% 30%, #fff8 0 6%, transparent 22%), radial-gradient(circle at 50% 55%, ${c} 0 30%, ${c}33 52%, transparent 70%)`,
    `conic-gradient(from ${n * 40}deg at 50% 50%, ${c}, transparent 25%, ${c}aa 45%, transparent 70%, ${c})`,
    `radial-gradient(ellipse 30% 46% at 50% 50%, ${c} 0 40%, transparent 72%), radial-gradient(circle at 50% 50%, ${c}22 0 60%, transparent 72%)`,
    `repeating-radial-gradient(circle at 50% 50%, ${c}cc 0 2px, transparent 3px 9px)`,
    `radial-gradient(circle at 30% 40%, ${c} 0 10%, transparent 14%), radial-gradient(circle at 64% 58%, ${c}bb 0 14%, transparent 18%), radial-gradient(circle at 48% 26%, ${c}88 0 7%, transparent 10%)`,
  ];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden>
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: shapes[(n - 1) % shapes.length],
          filter: `blur(${n === 3 ? 1 : 0.3}px) drop-shadow(0 0 ${size / 6}px ${c}55)`,
          maskImage: "radial-gradient(circle, #000 58%, transparent 71%)",
        }}
      />
      {showLabel && <span className="label absolute -bottom-4 left-1/2 -translate-x-1/2 !text-[8px] opacity-50">placeholder</span>}
    </div>
  );
}
