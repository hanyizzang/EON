"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PLANTS } from "@/data/catalog";
import { useBotanical } from "@/stores";

export function GalleryOverlay() {
  const router = useRouter();
  const index = useBotanical((s) => s.index);
  const setIndex = useBotanical((s) => s.setIndex);
  const hovered = useBotanical((s) => s.hovered);
  const plant = PLANTS[index];
  const shown = PLANTS.find((p) => p.id === hovered) ?? plant;
  const go = (d: number) => setIndex(Math.min(PLANTS.length - 1, Math.max(0, index + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Enter" && document.activeElement === document.body) router.push(`/botanical/${plant.id}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <div className="absolute left-10 top-28">
        <p className="label">Cultivation Hall</p>
        <h1 className="font-display mt-3 text-4xl font-light tracking-tight text-light">Botanical Archive</h1>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-silver">
          연구소에서 배양 중인 열 개의 표본. 좌우로 드래그해 둘러보고, 식물을 눌러 가까이 관찰하세요.
        </p>
      </div>

      {/* 현재/호버 식물명 */}
      <div key={shown.id} className="absolute inset-x-0 bottom-28 text-center motion-safe:animate-[fadeIn_0.6s_ease]">
        <p className="label" style={{ color: shown.color }}>
          {shown.code} · {shown.trait}
        </p>
        <p className="font-display mt-2 text-3xl font-light tracking-tight text-light">{shown.nameEn}</p>
        <p className="mt-1 text-sm text-silver">{shown.nameKo}</p>
      </div>

      <div className="absolute inset-x-10 bottom-10 flex items-end justify-between">
        <div className="pointer-events-auto flex items-center gap-6">
          <button
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="이전 식물"
            className="hairline flex h-11 w-11 items-center justify-center rounded-full border text-light transition hover:bg-light hover:text-void disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-light"
          >
            ←
          </button>
          <button
            onClick={() => go(1)}
            disabled={index === PLANTS.length - 1}
            aria-label="다음 식물"
            className="hairline flex h-11 w-11 items-center justify-center rounded-full border text-light transition hover:bg-light hover:text-void disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-light"
          >
            →
          </button>
          <button
            onClick={() => router.push(`/botanical/${plant.id}`)}
            className="font-mono text-[11px] tracking-[0.2em] text-silver transition hover:text-light"
          >
            OBSERVE {plant.code} ↗
          </button>
        </div>

        <ol className="flex items-center gap-2" aria-label="표본 위치">
          {PLANTS.map((p, i) => (
            <li key={p.id}>
              <button
                onClick={() => setIndex(i)}
                aria-label={`${p.nameEn} 위치로 이동`}
                aria-current={i === index}
                className="pointer-events-auto block py-3"
              >
                <span
                  className="block h-px transition-all duration-500"
                  style={{ width: i === index ? 40 : 14, background: i === index ? p.color : "#353b42" }}
                />
              </button>
            </li>
          ))}
        </ol>

        <p className="label tabular-nums">
          {String(index + 1).padStart(2, "0")} / {PLANTS.length}
        </p>
      </div>
    </>
  );
}
