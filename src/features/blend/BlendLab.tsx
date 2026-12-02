"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { IngredientObject } from "@/components/ui/IngredientObject";
import { INGREDIENTS, PLANTS, type Ingredient } from "@/data/catalog";
import { useSelection } from "@/stores";

const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

function Cell({ ing, selected, color, onToggle }: { ing: Ingredient; selected: boolean; color: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`group relative flex h-full flex-col items-start gap-3 border p-4 text-left transition-colors duration-300 ${
        selected ? "bg-carbon" : "hairline bg-transparent hover:bg-carbon/60"
      }`}
      style={selected ? { borderColor: color } : undefined}
    >
      <span
        aria-hidden
        className={`absolute right-3 top-3 flex h-4 w-4 items-center justify-center border text-[10px] transition ${
          selected ? "text-void" : "hairline text-transparent"
        }`}
        style={selected ? { background: color, borderColor: color } : undefined}
      >
        ✓
      </span>
      <IngredientObject ingredient={ing} size={52} />
      <span>
        <span className="font-display block text-[15px] leading-tight text-light">{ing.nameEn}</span>
        <span className="block text-xs text-silver">{ing.nameKo}</span>
      </span>
      <span className="line-clamp-2 text-[11.5px] leading-snug text-light/60">{ing.description}</span>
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
      router.push(`/synthesis/${body.id}`);
    } catch (e) {
      setStatus({ busy: false, error: e instanceof Error ? e.message : "요청에 실패했습니다." });
    }
  }

  return (
    <main className="min-h-screen px-10 pb-40 pt-28">
      <header className="mb-12 flex items-end justify-between">
        <div>
          <p className="label">Blend Lab · 50 Ingredients</p>
          <h1 className="font-display mt-3 text-4xl font-light tracking-tight">Compose Your Blend</h1>
        </div>
        <p className="max-w-sm text-right text-sm leading-relaxed text-silver">
          원하는 향료를 눌러 선택하세요. 한 종부터 쉰 종까지 자유롭게 고를 수 있으며, AI가 선택 전체를 하나의 향과 형태로 해석합니다.
        </p>
      </header>

      <div className="flex flex-col gap-px">
        {PLANTS.map((p) => (
          <section key={p.id} aria-labelledby={`row-${p.id}`} className="grid grid-cols-[180px_repeat(5,minmax(0,1fr))] gap-2 py-2">
            <div className="flex flex-col justify-center pr-4">
              <p className="label" style={{ color: p.color }}>
                {p.code}
              </p>
              <h2 id={`row-${p.id}`} className="font-display mt-1 text-base text-light">
                {p.nameEn}
              </h2>
              <p className="text-xs text-silver">{p.nameKo}</p>
            </div>
            {p.ingredients.map((ing) => (
              <Cell key={ing.id} ing={ing} color={p.color} selected={selected.includes(ing.id)} onToggle={() => toggle(ing.id)} />
            ))}
          </section>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-alloy/60 bg-void/85 backdrop-blur-md">
        <div className="flex h-20 items-center justify-between px-10">
          <p className="font-mono text-sm tabular-nums text-light" aria-live="polite">
            {String(count).padStart(2, "0")} <span className="text-silver">/ {INGREDIENTS.length} SELECTED</span>
          </p>
          <div className="flex items-center gap-6">
            {status.error && (
              <p role="alert" className="max-w-md text-right text-xs text-[#ff9b8a]">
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
              className="h-11 border border-light px-8 font-mono text-[12px] tracking-[0.24em] text-light transition hover:bg-light hover:text-void disabled:border-alloy disabled:text-alloy disabled:hover:bg-transparent"
            >
              {status.busy ? "REQUESTING…" : "SYNTHESIZE"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
