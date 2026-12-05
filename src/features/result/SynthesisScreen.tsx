"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { getIngredient, getPlant, type Plant } from "@/data/catalog";
import { blendEssenceCopy, blendPlantCopy } from "@/features/blend/blendLibraryCopy";
import { BLOOM, CULTIVATE, ESSENCE, HALL, OBSERVE, SEED } from "@/features/world/worldCopy";
import type { ArchiveRecord } from "@/lib/db";
import type { Step } from "@/lib/generation";
import styles from "./synthesis.module.css";
import { stepStatus } from "./useLocalRecord";

type Essence = { id: string; name: string; text: string };
type WorldScene = { image: string; kicker: string; lines: string[] };
type Scene =
  | { kind: "intro" }
  | { kind: "world"; scene: WorldScene }
  | { kind: "plant"; plant: Plant; essences: Essence[] }
  | { kind: "synth" };

const WORLD: WorldScene[] = [
  { image: "hall", kicker: "I · The Silent Hall", lines: HALL.slice(0, 3) },
  ...OBSERVE.matters.map((m) => ({ image: m.image, kicker: `II · Observe — ${m.en}`, lines: [m.text] })),
  { image: "seed", kicker: "III · The Seed", lines: SEED.body.slice(0, 3) },
  { image: "sprout", kicker: "IV · Cultivate", lines: CULTIVATE.body },
  { image: "entrance", kicker: "V · Bloom", lines: BLOOM },
  { image: "form", kicker: "VI · Essence", lines: ESSENCE.body },
];

const DURATION: Record<Scene["kind"], number> = { intro: 9000, world: 8500, plant: 6500, synth: 10000 };
const WORLD_PER_CYCLE = 3;
const STEPS: { step: Step; label: string }[] = [
  { step: "profile", label: "향 해석" },
  { step: "image", label: "병 이미지" },
  { step: "model3d", label: "3D" },
  { step: "mood", label: "무드컷" },
];

/** 고른 향료를 식물별로 묶는다(고른 순서 유지). */
function groupByPlant(ids: string[]) {
  const map = new Map<string, { plant: Plant; essences: Essence[] }>();
  for (const id of ids) {
    const ing = getIngredient(id);
    const plant = ing && getPlant(ing.plantId);
    if (!ing || !plant) continue;
    const copy = blendEssenceCopy[id];
    const entry = map.get(plant.id) ?? { plant, essences: [] };
    entry.essences.push({ id, name: copy?.nameEn ?? ing.nameEn, text: copy?.description ?? ing.description });
    map.set(plant.id, entry);
  }
  return [...map.values()];
}

/** 한 바퀴: 시작(첫 바퀴만) → 세계관 3장면(바퀴마다 다른 장면) → 고른 식물 → 합성. */
function cycleScenes(cycle: number, plants: ReturnType<typeof groupByPlant>): Scene[] {
  const world = Array.from({ length: WORLD_PER_CYCLE }, (_, i) => WORLD[(cycle * WORLD_PER_CYCLE + i) % WORLD.length]);
  return [
    ...(cycle === 0 ? [{ kind: "intro" } as const] : []),
    ...world.map((scene) => ({ kind: "world", scene }) as const),
    ...plants.map((p) => ({ kind: "plant", ...p }) as const),
    { kind: "synth" },
  ];
}

// 이름이 흩어질 자리: 화면 중앙 기준 오프셋(결정적이라 재렌더해도 같은 자리).
function spot(i: number, n: number, rx: number, ry: number) {
  const a = (i / Math.max(n, 1)) * Math.PI * 2 + (i % 3) * 0.4;
  const r = 0.55 + ((i * 37) % 45) / 100;
  return { x: Math.cos(a) * rx * r, y: Math.sin(a) * ry * r };
}

function Intro({ code, names }: { code: string; names: string[] }) {
  return (
    <div className={styles.scene}>
      {names.map((n, i) => {
        const { x, y } = spot(i, names.length, 42, 36);
        return (
          <span key={n} className={`${styles.float} font-mono text-[11px] tracking-[0.2em] text-silver/70`} style={{ left: `${50 + x}%`, top: `${50 + y}%`, "--i": i } as CSSProperties}>
            {n}
          </span>
        );
      })}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className={`${styles.line} label`}>{code}</p>
        <p className={`${styles.line} font-display mt-4 text-4xl font-light text-light`} style={{ "--i": 1 } as CSSProperties}>
          배양을 시작합니다
        </p>
        <p className={`${styles.line} mt-3 text-sm text-silver`} style={{ "--i": 2 } as CSSProperties}>
          고른 향료 {names.length}종을 하나의 향과 형태로 기르는 중입니다.
        </p>
      </div>
    </div>
  );
}

function World({ scene }: { scene: WorldScene }) {
  return (
    <div className={styles.scene}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 전체 화면 배경 */}
      <img src={`/eon-world/${scene.image}.webp`} alt="" className={styles.bg} />
      <div className={styles.shade} />
      <div className="absolute bottom-32 left-16 max-w-2xl xl:left-24">
        <p className={`${styles.line} label`}>{scene.kicker}</p>
        {scene.lines.map((l, i) => (
          <p key={l} className={`${styles.line} mt-4 text-lg leading-relaxed text-light/90`} style={{ "--i": i + 1 } as CSSProperties}>
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}

function PlantScene({ plant, essences }: { plant: Plant; essences: Essence[] }) {
  const sides = [essences.filter((_, i) => i % 2 === 0), essences.filter((_, i) => i % 2 === 1)];
  const copy = blendPlantCopy[plant.id];
  const list = (items: Essence[], align: string, offset: number) => (
    <ul className={`flex w-72 flex-col gap-8 ${align}`}>
      {items.map((e, i) => (
        <li key={e.id} className={styles.line} style={{ "--i": offset + i * 2 } as CSSProperties}>
          <p className="font-display text-xl font-light" style={{ color: plant.color }}>{e.name}</p>
          <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-light/75">{e.text}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`${styles.scene} flex flex-col items-center justify-center`}>
      <p className={`${styles.line} label mb-6`}>In Synthesis · Your Selection</p>
      <div className="flex items-center gap-14">
        {list(sides[0], "text-right", 1)}
        <div className={`${styles.plantImage} relative aspect-square w-[min(42vh,30vw)]`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 식물 표본 이미지 */}
          <img src={`/blend-plants/${plant.form}.webp`} alt="" className="h-full w-full object-contain" />
        </div>
        {list(sides[1], "text-left", 2)}
      </div>
      <p className={`${styles.line} font-display mt-6 text-2xl font-light text-light`} style={{ "--i": 1 } as CSSProperties}>
        {copy?.nameEn ?? plant.nameEn}
      </p>
      <p className="text-sm text-silver">{copy?.nameKo ?? plant.nameKo}</p>
    </div>
  );
}

function Synth({ names }: { names: string[] }) {
  return (
    <div className={styles.scene}>
      {names.map((n, i) => {
        const { x, y } = spot(i, names.length, 40, 34);
        return (
          <span key={n} className={`${styles.converge} font-mono text-[11px] tracking-[0.2em] text-light`} style={{ "--x": `${x}vw`, "--y": `${y}vh`, "--i": i } as CSSProperties}>
            {n}
          </span>
        );
      })}
      <div className={styles.core} />
      <p className={`${styles.line} absolute inset-x-0 bottom-36 text-center text-sm text-light/80`} style={{ "--i": 4 } as CSSProperties}>
        고른 향료를 하나의 향과 형태로 해석하고 있습니다.
      </p>
    </div>
  );
}

function Progress({ record }: { record: ArchiveRecord }) {
  return (
    <ol className="absolute inset-x-0 bottom-10 flex justify-center gap-10" aria-label="합성 진행">
      {STEPS.map(({ step, label }) => {
        const s = stepStatus(record, step);
        return (
          <li key={step} className={`flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] ${s === "succeeded" ? "text-light" : "text-silver/50"}`}>
            <span className={`h-1 w-1 rounded-full ${s === "succeeded" ? "bg-light" : s === "running" ? "animate-pulse bg-silver" : "bg-alloy"}`} aria-hidden />
            {label}
            <span className="sr-only">{s === "succeeded" ? "완료" : s === "running" ? "진행 중" : "대기"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** 이미지·3D·무드컷이 모두 끝날 때까지 보여 주는 전체 화면 합성 연출. complete가 되면 완료 장면 뒤 onDone. */
export function SynthesisScreen({ record, complete, onDone }: { record: ArchiveRecord; complete: boolean; onDone: () => void }) {
  const plants = useMemo(() => groupByPlant(record.ingredientIds), [record.ingredientIds]);
  const names = useMemo(() => plants.flatMap((p) => p.essences.map((e) => e.name)), [plants]);
  const [pos, setPos] = useState({ cycle: 0, index: 0 });
  const scenes = useMemo(() => cycleScenes(pos.cycle, plants), [pos.cycle, plants]);
  const scene = scenes[pos.index];

  useEffect(() => {
    if (complete) return;
    const t = setTimeout(
      () => setPos((p) => (p.index + 1 < scenes.length ? { ...p, index: p.index + 1 } : { cycle: p.cycle + 1, index: 0 })),
      DURATION[scene.kind],
    );
    return () => clearTimeout(t);
  }, [pos, scene.kind, scenes.length, complete]);

  useEffect(() => {
    if (!complete) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [complete, onDone]);

  return (
    <div className={styles.screen} role="status" aria-label="향수 합성 중">
      {complete ? (
        <div className={`${styles.complete} absolute inset-0 flex flex-col items-center justify-center text-center`}>
          <p className="label">{record.code}</p>
          <p className="font-display mt-4 text-4xl font-light text-light">합성 완료</p>
        </div>
      ) : (
        <div key={`${pos.cycle}-${pos.index}`} className="absolute inset-0">
          {scene.kind === "intro" && <Intro code={record.code} names={names} />}
          {scene.kind === "world" && <World scene={scene.scene} />}
          {scene.kind === "plant" && <PlantScene plant={scene.plant} essences={scene.essences} />}
          {scene.kind === "synth" && <Synth names={names} />}
        </div>
      )}
      <Progress record={record} />
    </div>
  );
}
