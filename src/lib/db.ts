"use client";

import Dexie, { type EntityTable } from "dexie";
import type { Profile } from "@/lib/generation";

export type FileKey = "image" | "mood" | "model3d";

/** 브라우저 로컬 기록(R10). 다른 기기와 동기화하지 않는다. */
export type ArchiveRecord = {
  id: string;
  code: string;
  createdAt: string;
  savedAt: string;
  ingredientIds: string[];
  profile: Profile;
  image?: Blob;
  mood?: Blob;
  model3d?: Blob;
};

type PendingRecord = { id: string; error?: string };

export const db = new Dexie("botanical-scent-archive") as Dexie & {
  records: EntityTable<ArchiveRecord, "id">;
  pendingRecords: EntityTable<PendingRecord, "id">;
};
db.version(1).stores({ records: "id, createdAt" });
db.version(2).stores({ records: "id, createdAt", pendingRecords: "id" });

export async function trackArchiveGeneration(id: string) {
  await db.pendingRecords.put({ id });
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
