"use client";

import { useEffect } from "react";
import type { Step } from "@/lib/generation";
import { useActiveBlend } from "@/stores";
import { stepStatus, useGenerationRunner, useRecord } from "./useLocalRecord";

const STEPS: Step[] = ["profile", "image", "model3d", "mood"];

/** 레이아웃에 상주하며 진행 중인 BLEND LAB 생성을 페이지와 상관없이 끝까지 실행한다. */
export function GenerationKeeper() {
  const id = useActiveBlend((s) => s.id);
  const set = useActiveBlend((s) => s.set);
  const record = useRecord(id ?? "");
  useGenerationRunner(id ? record : null);

  useEffect(() => {
    if (!id || record === undefined) return;
    // 기록이 지워졌거나 더 실행할 단계가 없으면(성공·실패 확정) 진행 표시를 내린다.
    if (record === null || !STEPS.some((s) => stepStatus(record, s) === "running")) set(null);
  }, [id, record, set]);

  return null;
}
