"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type CSSProperties, useState, useSyncExternalStore } from "react";
import { INGREDIENTS, PLANTS, type Ingredient } from "@/data/catalog";
import { trackArchiveGeneration } from "@/lib/db";
import { playfairDisplay } from "@/lib/fonts";
import { useSelection } from "@/stores";
import styles from "./blend.module.css";
import { blendEssenceCopy, blendPlantCopy } from "./blendLibraryCopy";

const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

function Cell({ ing, selected, color, onToggle }: { ing: Ingredient; selected: boolean; color: string; onToggle: () => void }) {
  const copy = blendEssenceCopy[ing.id];

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={styles.card}
      style={{ "--plant-color": color } as CSSProperties}
    >
      <span>
        <span className={styles.cardName}>{copy?.nameEn ?? ing.nameEn}</span>
        <span className={styles.cardKoreanName}>{copy?.note ?? ing.nameKo}</span>
      </span>
      <span className={styles.cardDescription}>{copy?.description ?? ing.description}</span>
    </button>
  );
}

export function BlendLab() {
  const router = useRouter();
  const hydrated = useHydrated();
  const ids = useSelection((s) => s.ids);
  const toggle = useSelection((s) => s.toggle);
  const clear = useSelection((s) => s.clear);
  const [status, setStatus] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const selected = hydrated ? ids : [];
  const count = selected.length;

  async function synthesize() {
    if (count === 0 || status.busy) return;
    setStatus({ busy: true });
    try {
      const res = await fetch("/api/generations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ingredientIds: selected }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `요청 실패 (${res.status})`);
      if (typeof body.id !== "string") throw new Error("조향 요청 결과를 확인하지 못했습니다.");
      await trackArchiveGeneration(body.id).catch(() => {
        // Let synthesis continue. The result page can retry local registration.
      });
      router.push(`/synthesis/${body.id}`);
    } catch (e) {
      setStatus({ busy: false, error: e instanceof Error ? e.message : "요청에 실패했습니다." });
    }
  }

  return (
    <main className={styles.lab}>
      <header className={styles.intro}>
        <div>
          <p className="label">Blend Lab · 50 Ingredients</p>
          <h1 className={`${playfairDisplay.className} mt-3 text-4xl font-normal tracking-tight`}>Compose Your Blend</h1>
        </div>
        <p className={styles.introCopy}>
          원하는 향료를 눌러 선택하세요. 한 종부터 쉰 종까지 자유롭게 고를 수 있으며, AI가 선택 전체를 하나의 향과 형태로 해석합니다.
        </p>
      </header>

      <div>
        {PLANTS.map((plant) => {
          const copy = blendPlantCopy[plant.id] ?? plant;

          return (
            <section key={plant.id} aria-labelledby={`row-${plant.id}`} className={styles.row}>
              <div className={styles.specimen}>
                <div className={styles.specimenImage}>
                  <Image
                    src={`/blend-plants/${plant.form}.webp`}
                    alt=""
                    fill
                    unoptimized
                  />
                </div>
                <div className={styles.specimenInfo}>
                  <p className="label" style={{ color: plant.color }}>{copy.code}</p>
                  <h2 id={`row-${plant.id}`} className={`${styles.specimenName} ${playfairDisplay.className}`}>{copy.nameEn}</h2>
                  <p className="text-sm text-light">{copy.nameKo}</p>
                </div>
              </div>
              <div className={styles.cardList}>
                {plant.ingredients.map((ingredient) => (
                  <Cell
                    key={ingredient.id}
                    ing={ingredient}
                    color={plant.color}
                    selected={selected.includes(ingredient.id)}
                    onToggle={() => toggle(ingredient.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-alloy/60 bg-void/85 backdrop-blur-md">
        <div className={`${styles.actions} flex items-center justify-between`}>
          <p className="shrink-0 font-mono text-xs tabular-nums text-light sm:text-sm" aria-live="polite">
            {String(count).padStart(2, "0")} <span className="text-silver">/ {INGREDIENTS.length} SELECTED</span>
          </p>
          <div className="flex items-center gap-3 sm:gap-6">
            {status.error && (
              <p role="alert" className={styles.actionError}>
                {status.error}
              </p>
            )}
            <button
              type="button"
              onClick={clear}
              disabled={count === 0}
              className="font-mono text-[11px] tracking-[0.2em] text-silver transition hover:text-light disabled:opacity-30"
            >
              RESET
            </button>
            <button
              type="button"
              onClick={synthesize}
              disabled={count === 0 || status.busy}
              className="h-11 border border-light px-3 font-mono text-[11px] sm:px-8 sm:text-[12px] tracking-[0.24em] text-light transition hover:bg-light hover:text-void disabled:border-alloy disabled:text-alloy disabled:hover:bg-transparent"
            >
              {status.busy ? "REQUESTING…" : "SYNTHESIZE"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
