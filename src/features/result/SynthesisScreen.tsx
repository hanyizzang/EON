"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { getIngredient, getPlant } from "@/data/catalog";
import type { ArchiveRecord } from "@/lib/db";
import type { Step, StepStatus } from "@/lib/generation";
import type { SynthPhase } from "./SynthesisParticles";
import styles from "./synthesis.module.css";
import { stepStatus } from "./useLocalRecord";

const SynthesisParticles = dynamic(() => import("./SynthesisParticles").then((m) => m.SynthesisParticles), { ssr: false });

const TASKS: { step: Step; label: string }[] = [
  { step: "profile", label: "향 해석" },
  { step: "image", label: "원본 이미지" },
  { step: "model3d", label: "3D" },
  { step: "mood", label: "무드컷" },
];

const STAGE_LABEL: Record<SynthPhase, string> = { gather: "I · Gathering", ascend: "II · Orbit", crystal: "III · Crystallization", done: "" };

const STATUS_TEXT: Record<StepStatus, string> = { pending: "대기", running: "", succeeded: "완료", failed: "실패" };

/** 고른 향료가 속한 식물들의 색(입자 색). */
function plantColors(ids: string[]) {
  return [...new Set(ids.map((id) => getPlant(getIngredient(id)?.plantId ?? "")?.color).filter((c): c is string => Boolean(c)))];
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** 하단에 작게: 단계마다 점과 상태, 진행 중이면 경과 시간. */
function Progress({ record }: { record: ArchiveRecord }) {
  const [now, setNow] = useState(() => Date.now());
  const [starts, setStarts] = useState<Partial<Record<Step, number>>>({});
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // 진행 중이 된 단계의 시작 시각을 기억한다(이 화면 기준 경과 시간).
  const missing = TASKS.filter(({ step }) => stepStatus(record, step) === "running" && starts[step] === undefined);
  if (missing.length) setStarts((p) => ({ ...p, ...Object.fromEntries(missing.map(({ step }) => [step, now])) }));

  return (
    <ol className="flex gap-7 font-mono text-[10px] tracking-[0.16em]" aria-label="작업 현황">
      {TASKS.map(({ step, label }) => {
        const s = stepStatus(record, step);
        const start = starts[step];
        return (
          <li key={step} className={`flex items-center gap-2 ${s === "pending" ? "text-silver/45" : "text-light/85"}`}>
            <span className={styles.dot} data-status={s} aria-hidden />
            {label}
            <span className="text-silver/70">{s === "running" ? (start !== undefined ? mmss(now - start) : "") : STATUS_TEXT[s]}</span>
            {s === "running" && <span className="sr-only">진행 중</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** 이미지·3D·무드컷이 모두 끝날 때까지 보여 주는 전체 화면 형성 애니메이션. complete가 되면 입자가 가운데로 모여 빛나는 구 → 어둠으로 빠짐 → onDone. */
export function SynthesisScreen({ record, complete, onDone }: { record: ArchiveRecord; complete: boolean; onDone: () => void }) {
  // 기록이 갱신될 때마다 배열이 새로 오므로 내용으로 고정한다(입자가 처음부터 다시 시작되지 않게).
  const idsKey = record.ingredientIds.join(",");
  const colors = useMemo(() => plantColors(idsKey.split(",")), [idsKey]);
  const [reduce] = useState(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!complete) return;
    const t = setTimeout(onDone, 4300);
    return () => clearTimeout(t);
  }, [complete, onDone]);

  const phase: SynthPhase = complete ? "done" : !record.profile ? "gather" : !record.image ? "ascend" : "crystal";

  return (
    <div className={`${styles.screen} ${complete ? styles.leaving : ""}`} role="status" aria-label="향수 합성 중">
      <SynthesisParticles colors={colors} phase={phase} reduce={reduce} />

      <div className={`${styles.chrome} pointer-events-none absolute inset-x-16 top-24 flex justify-between xl:inset-x-24`} data-hidden={complete}>
        <p className="label">{record.code}</p>
        <p key={phase} className={`${styles.fade} label`}>
          {STAGE_LABEL[phase]}
        </p>
      </div>


      <div className={`${styles.chrome} pointer-events-none absolute bottom-9 left-1/2 -translate-x-1/2`} data-hidden={complete}>
        <Progress record={record} />
      </div>
    </div>
  );
}
