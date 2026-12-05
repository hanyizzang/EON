"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { recordsApi, type ArchiveRecord } from "@/lib/db";
import type { Step, StepStatus } from "@/lib/generation";

/** 열어 본 기록 캐시. 결과 페이지와 상주 실행기(GenerationKeeper)가 같은 값을 본다. null: 기록 없음. */
const useRecords = create<Record<string, ArchiveRecord | null>>(() => ({}));
const put = (id: string, record: ArchiveRecord | null) => useRecords.setState({ [id]: record });

/** undefined: 읽는 중, null: 기록 없음. */
export function useRecord(id: string) {
  const record = useRecords((s) => s[id]);
  useEffect(() => {
    if (!id) return;
    recordsApi<ArchiveRecord | null>(`/${id}`).then((r) => put(id, r), () => put(id, null));
  }, [id]);
  return id ? record : undefined;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ready: Record<Step, (r: ArchiveRecord) => boolean> = {
  profile: () => true,
  image: (r) => Boolean(r.profile),
  mood: (r) => Boolean(r.image),
  model3d: (r) => Boolean(r.image),
};

export function stepStatus(r: ArchiveRecord, s: Step): StepStatus {
  if (r[s]) return "succeeded";
  if (r.errors?.[s]) return "failed";
  return ready[s](r) ? "running" : "pending";
}

/** 같은 단계가 두 번 호출되지 않게 막는다(재렌더·StrictMode 이중 effect). */
const inflight = new Set<string>();

/** 서버가 단계를 실행·저장한다. 3D는 완료될 때까지 2초 간격으로 다시 부른다. */
async function runStep(r: ArchiveRecord, s: Step, retry = false) {
  const key = `${r.id}:${s}`;
  if (inflight.has(key)) return;
  inflight.add(key);
  try {
    // ponytail: 고정 2초 간격·최대 15분. 필요하면 진행률 기반으로 조정.
    for (let i = 0; i < 450; i++) {
      const next = await recordsApi<ArchiveRecord>(`/${r.id}/${s}${retry && i === 0 ? "?retry=1" : ""}`, { method: "POST" });
      put(r.id, next);
      if (stepStatus(next, s) !== "running") return;
      await sleep(2000);
    }
    throw new Error("3D 생성 시간이 초과되었습니다.");
  } catch (e) {
    const message = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    const cur = useRecords.getState()[r.id];
    if (cur) put(r.id, { ...cur, errors: { ...cur.errors, [s]: message } });
  } finally {
    inflight.delete(key);
  }
}

/** 결과 페이지가 열려 있는 동안 남은 단계를 실행한다. 이미 저장된 단계는 다시 호출하지 않는다. */
export function useGenerationRunner(record: ArchiveRecord | null | undefined) {
  useEffect(() => {
    if (!record) return;
    for (const s of Object.keys(ready) as Step[]) {
      if (stepStatus(record, s) === "running") void runStep(record, s);
    }
  }, [record]);
}

/** 실패한 단계만 다시 시도한다. 3D는 실패한 Meshy 작업 대신 새 작업을 만든다. */
export function retryStep(id: string, s: Step) {
  const r = useRecords.getState()[id];
  if (!r) return;
  void runStep(r, s, true); // inflight 등록이 먼저라 아래 갱신으로 실행기가 같은 단계를 또 부르지 않는다.
  const { [s]: _, ...errors } = r.errors ?? {};
  put(id, { ...r, errors });
}
