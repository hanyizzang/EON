"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db, isQuotaError, type ArchiveRecord } from "@/lib/db";
import type { Profile, Step, StepStatus } from "@/lib/generation";

/** undefined: 읽는 중, null: 기록 없음. */
export function useRecord(id: string) {
  const [state, setState] = useState<{ id: string; record: ArchiveRecord | null }>();
  useEffect(() => {
    const sub = liveQuery(() => db.records.get(id)).subscribe({
      next: (record) => setState({ id, record: record ?? null }),
      error: () => setState({ id, record: null }),
    });
    return () => sub.unsubscribe();
  }, [id]);
  return state?.id === id ? state.record : undefined;
}

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `요청 실패 (${res.status})`);
  return res;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const STEPS: Record<Step, (r: ArchiveRecord) => Promise<Partial<ArchiveRecord>>> = {
  profile: async (r) => {
    const res = await api("/api/profile", { method: "POST", body: JSON.stringify({ ingredientIds: r.ingredientIds }) });
    return { profile: (await res.json()) as Profile };
  },
  image: async (r) => ({ image: await (await api("/api/image", { method: "POST", body: JSON.stringify(r.profile) })).blob() }),
  mood: async (r) => {
    const form = new FormData();
    form.append("image", r.image!);
    form.append("profile", JSON.stringify(r.profile));
    return { mood: await (await api("/api/mood", { method: "POST", body: form })).blob() };
  },
  model3d: async (r) => {
    let taskId = r.meshyTaskId;
    if (!taskId) {
      taskId = ((await (await api("/api/model", { method: "POST", body: r.image! })).json()) as { taskId: string }).taskId;
      await db.records.update(r.id, { meshyTaskId: taskId }); // 새로고침 후에도 같은 작업을 이어서 조회
    }
    // ponytail: 고정 2초 간격·최대 15분. 필요하면 진행률 기반으로 조정.
    for (let i = 0; i < 450; i++) {
      const res = await api(`/api/model/${taskId}`);
      if (res.headers.get("content-type")?.includes("gltf")) return { model3d: await res.blob() };
      await sleep(2000);
    }
    throw new Error("3D 생성 시간이 초과되었습니다.");
  },
};

const ready: Record<Step, (r: ArchiveRecord) => boolean> = {
  profile: () => true,
  image: (r) => Boolean(r.profile),
  mood: (r) => Boolean(r.image),
  model3d: (r) => Boolean(r.image),
};

const done = (r: ArchiveRecord, s: Step) => Boolean(r[s]);

export function stepStatus(r: ArchiveRecord, s: Step): StepStatus {
  if (done(r, s)) return "succeeded";
  if (r.errors?.[s]) return "failed";
  return ready[s](r) ? "running" : "pending";
}

/** 같은 단계가 두 번 호출되지 않게 막는다(재렌더·StrictMode 이중 effect). */
const inflight = new Set<string>();

async function runStep(r: ArchiveRecord, s: Step) {
  const key = `${r.id}:${s}`;
  if (inflight.has(key)) return;
  inflight.add(key);
  try {
    const patch = await STEPS[s](r);
    await db.records.update(r.id, { ...patch, savedAt: new Date().toISOString() });
  } catch (e) {
    const message = isQuotaError(e)
      ? "브라우저 저장 공간이 부족해 결과를 저장하지 못했습니다."
      : (e instanceof Error ? e.message : String(e)).slice(0, 300);
    await db.records.update(r.id, { [`errors.${s}`]: message });
  } finally {
    inflight.delete(key);
  }
}

/** 결과 페이지가 열려 있는 동안 남은 단계를 순서대로 실행한다. 이미 저장된 단계는 다시 호출하지 않는다. */
export function useGenerationRunner(record: ArchiveRecord | null | undefined) {
  useEffect(() => {
    if (!record) return;
    for (const s of Object.keys(STEPS) as Step[]) {
      if (stepStatus(record, s) === "running") void runStep(record, s);
    }
  }, [record]);
}

/** 실패한 단계만 다시 시도한다. 3D는 실패한 Meshy 작업 대신 새 작업을 만든다. */
export function retryStep(id: string, s: Step) {
  return db.records.update(id, { [`errors.${s}`]: undefined, ...(s === "model3d" ? { meshyTaskId: undefined } : {}) });
}

export function useObjectUrl(blob: Blob | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URL은 생성·해제를 effect에서 관리
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return blob ? url : undefined;
}
