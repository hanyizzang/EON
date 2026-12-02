"use client";

import Link from "next/link";
import { useEffect } from "react";
import { IngredientObject } from "@/components/ui/IngredientObject";
import { PLANTS, getPlant, type Ingredient } from "@/data/catalog";
import { useBotanical } from "@/stores";

function IngredientCard({ ing, align, color }: { ing: Ingredient; align: "left" | "right"; color: string }) {
  return (
    <article className={`flex items-center gap-5 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <IngredientObject ingredient={ing} size={84} />
      <div className="max-w-[230px]">
        <p className="label" style={{ color }}>
          {ing.id.toUpperCase()}
        </p>
        <h3 className="font-display mt-1 text-lg leading-tight text-light">{ing.nameEn}</h3>
        <p className="text-xs text-silver">{ing.nameKo}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-light/75">{ing.description}</p>
        <p className="mt-2 font-mono text-[10px] tracking-wider text-silver/70">{ing.keywords.join(" · ")}</p>
      </div>
    </article>
  );
}

export function SpecimenOverlay({ id }: { id: string }) {
  const plant = getPlant(id)!;
  const idx = PLANTS.findIndex((p) => p.id === id);
  const prev = PLANTS[idx - 1];
  const next = PLANTS[idx + 1];
  const setIndex = useBotanical((s) => s.setIndex);

  // 상세에서 전체로 돌아가면 이 식물 위치에서 갤러리가 이어지도록 기록
  useEffect(() => setIndex(idx), [idx, setIndex]);

  const left = plant.ingredients.slice(0, 2);
  const right = plant.ingredients.slice(2);

  return (
    <div className="absolute inset-0">
      <header className="absolute inset-x-0 top-24 text-center">
        <p className="label">
          Specimen {plant.code} · {plant.trait}
        </p>
        <h1 className="font-display mt-3 text-5xl font-light tracking-tight text-light">{plant.nameEn}</h1>
        <p className="mt-1 text-sm text-silver">{plant.nameKo}</p>
      </header>

      <section aria-label="향료 1–2" className="absolute left-14 top-1/2 flex -translate-y-1/2 flex-col gap-16">
        {left.map((ing) => (
          <IngredientCard key={ing.id} ing={ing} align="left" color={plant.color} />
        ))}
      </section>
      <section aria-label="향료 3–5" className="absolute right-14 top-1/2 flex -translate-y-1/2 flex-col gap-12">
        {right.map((ing) => (
          <IngredientCard key={ing.id} ing={ing} align="right" color={plant.color} />
        ))}
      </section>

      <footer className="absolute inset-x-14 bottom-10 flex items-end justify-between gap-10">
        <Link
          href={prev ? `/botanical/${prev.id}` : "#"}
          aria-disabled={!prev}
          className={`pointer-events-auto font-mono text-[11px] tracking-[0.2em] ${prev ? "text-silver hover:text-light" : "invisible"}`}
        >
          ← {prev?.nameEn}
        </Link>
        <div className="max-w-lg text-center">
          <p className="text-[13px] leading-relaxed text-silver">{plant.growth}</p>
          <Link
            href="/botanical"
            className="pointer-events-auto mt-5 inline-block font-mono text-[11px] tracking-[0.2em] text-light underline-offset-8 hover:underline"
          >
            ALL SPECIMENS
          </Link>
          <p className="label mt-3 !text-[9px] opacity-50">드래그로 회전 · 휠로 확대 · 3D는 임시 형태(placeholder)</p>
        </div>
        <Link
          href={next ? `/botanical/${next.id}` : "#"}
          aria-disabled={!next}
          className={`pointer-events-auto font-mono text-[11px] tracking-[0.2em] ${next ? "text-silver hover:text-light" : "invisible"}`}
        >
          {next?.nameEn} →
        </Link>
      </footer>
    </div>
  );
}
