"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { playfairDisplay } from "@/lib/fonts";
import { useBotanical } from "@/stores";
import { botanicalPlants } from "./botanicalCopy";

export function GalleryOverlay() {
  const router = useRouter();
  const index = useBotanical((s) => s.index);
  const setIndex = useBotanical((s) => s.setIndex);
  const plant = botanicalPlants[index];
  const go = (d: number) => setIndex((index + d + botanicalPlants.length) % botanicalPlants.length); // 원형: 끝에서 처음으로 이어짐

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
      <div className="absolute inset-x-[clamp(20px,2.6vw,48px)] top-[108px] [@media(max-width:700px)]:top-[94px]">
        <p className="label">Cultivation Hall</p>
        <h1 className={`${playfairDisplay.className} mt-3 text-4xl font-normal tracking-tight`}>Botanical Archive</h1>
        <p className="mt-3 max-w-[400px] text-[14px]/[1.65] text-[#c1c8cf] [word-break:keep-all]">
          당신을 둘러싼 열 개의 표본.<br />
          좌우로 드래그해 둘러보고, 식물을 눌러 가까이 관찰하세요.
        </p>
      </div>

      <div className="absolute inset-x-10 bottom-10 flex items-end justify-between">
        <div className="pointer-events-auto flex items-center gap-6">
          <button
            onClick={() => go(-1)}
            aria-label="이전 식물"
            className="hairline flex h-11 w-11 items-center justify-center rounded-full border text-light transition hover:bg-light hover:text-void"
          >
            ←
          </button>
          <button
            onClick={() => go(1)}
            aria-label="다음 식물"
            className="hairline flex h-11 w-11 items-center justify-center rounded-full border text-light transition hover:bg-light hover:text-void"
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

        <p className="label tabular-nums">
          {String(index + 1).padStart(2, "0")} / {botanicalPlants.length}
        </p>
      </div>
    </>
  );
}
