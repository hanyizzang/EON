"use client";

import Dexie, { type EntityTable } from "dexie";
import type { Profile, Step } from "@/lib/generation";

export type FileKey = "image" | "mood" | "model3d";

/**
 * 브라우저 로컬 기록(R10). id는 향료 조합 키라서 같은 조합은 하나의 결과만 가진다.
 * 생성 진행 상태도 여기 둔다: 결과가 있으면 성공, errors에 있으면 실패, 둘 다 없으면 진행 대상.
 */
export type ArchiveRecord = {
  id: string;
  code: string;
  createdAt: string;
  savedAt: string;
  ingredientIds: string[];
  profile?: Profile;
  image?: Blob;
  mood?: Blob;
  model3d?: Blob;
  meshyTaskId?: string;
  errors?: Partial<Record<Step, string>>;
};

export const db = new Dexie("botanical-scent-archive") as Dexie & {
  records: EntityTable<ArchiveRecord, "id">;
};
db.version(1).stores({ records: "id, createdAt" });
db.version(2).stores({ records: "id, createdAt", pendingRecords: "id" });
db.version(3).stores({ records: "id, createdAt", pendingRecords: null });

export const comboKey = (ids: string[]) => [...new Set(ids)].sort().join("_");

/** 같은 조합의 기록이 있으면 그대로, 없으면 새 기록을 만든다. 반환값은 기록 id. */
export async function openRecord(ids: string[]): Promise<string> {
  const id = comboKey(ids);
  if (await db.records.get(id)) return id;
  const now = new Date();
  const ymd = now.toISOString().slice(2, 10).replaceAll("-", "");
  await db.records.add({
    id,
    code: `PLB-${ymd}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`, // 연구 코드 형식은 후보
    createdAt: now.toISOString(),
    savedAt: now.toISOString(),
    ingredientIds: id.split("_"),
  });
  void navigator.storage?.persist?.().catch(() => {});
  return id;
}

export const FILE_NAMES: Record<FileKey, string> = { image: "bottle.png", mood: "moodcut.png", model3d: "model.glb" };

export function isQuotaError(e: unknown) {
  return e instanceof Error && (e.name === "QuotaExceededError" || e.message.includes("QuotaExceeded"));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
