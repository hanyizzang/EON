"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { playfairDisplay } from "@/lib/fonts";
import { useBotanical } from "@/stores";
import { botanicalPlants, getBotanicalPlant } from "./botanicalCopy";
import { SpecimenCards } from "./SpecimenCards";

export function SpecimenOverlay({ id }: { id: string }) {
  const plant = getBotanicalPlant(id)!;
  const idx = botanicalPlants.findIndex((p) => p.id === id);
  const prev = botanicalPlants[(idx + botanicalPlants.length - 1) % botanicalPlants.length]; // 원형 배치라 양 끝이 이어짐
  const next = botanicalPlants[(idx + 1) % botanicalPlants.length];
  const setIndex = useBotanical((s) => s.setIndex);
  const router = useRouter();
  const footer = useRef<HTMLElement>(null);
  const cardLayer = useRef<HTMLDivElement>(null);
  const exitAnimation = useRef<Animation | null>(null);

  function navigateToSpecimen(event: { preventDefault: () => void }, nextId: string) {
    const layer = cardLayer.current;
    if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    event.preventDefault();
    if (exitAnimation.current) return;

    const fade = layer.animate(
      [{ opacity: getComputedStyle(layer).opacity }, { opacity: 0 }],
      { duration: 150, easing: "ease-in", fill: "forwards" },
    );
    exitAnimation.current = fade;
    void fade.finished.then(() => router.push(`/botanical/${nextId}`), () => {});
  }

  // 상세에서 전체로 돌아가면 이 식물 위치에서 갤러리가 이어지도록 기록
  useEffect(() => setIndex(idx), [idx, setIndex]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      exitAnimation.current?.cancel();
      exitAnimation.current = null;
      router.push("/botanical");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  useEffect(() => () => {
    exitAnimation.current?.cancel();
    exitAnimation.current = null;
  }, [id]);

  return (
    <div className="absolute inset-0">
      <header className="absolute inset-x-0 top-16 text-center">
        <p className="label">
          {plant.code} · {plant.traitEn}
        </p>
        <h1 className={`${playfairDisplay.className} mt-3 text-5xl font-normal tracking-tight text-light`}>{plant.nameEn}</h1>
        <p className="mt-1 text-sm text-silver">{plant.nameKo}</p>
      </header>

      <SpecimenCards key={plant.id} plant={plant} footer={footer} layerRef={cardLayer} />

      <footer ref={footer} className="absolute inset-x-14 bottom-10 flex items-end justify-between gap-10">
        <Link
          href={prev ? `/botanical/${prev.id}` : "#"}
          onNavigate={(event) => { if (prev) navigateToSpecimen(event, prev.id); }}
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
          <p className="label mt-3 !text-[9px] opacity-50">드래그로 회전 · ESC로 돌아가기</p>
        </div>
        <Link
          href={next ? `/botanical/${next.id}` : "#"}
          onNavigate={(event) => { if (next) navigateToSpecimen(event, next.id); }}
          aria-disabled={!next}
          className={`pointer-events-auto font-mono text-[11px] tracking-[0.2em] ${next ? "text-silver hover:text-light" : "invisible"}`}
        >
          {next?.nameEn} →
        </Link>
      </footer>
    </div>
  );
}
