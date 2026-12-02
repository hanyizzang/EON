"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { ApiError, generationQuery } from "@/features/generation/useGeneration";
import { db, isQuotaError, type ArchiveRecord, type FileKey } from "@/lib/db";
import { isSettled, type GenerationView } from "@/lib/generation";

async function saveFile(record: ArchiveRecord, key: FileKey, url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`향수 파일을 내려받지 못했습니다 (${response.status}).`);
  const blob = await response.blob();

  return db.transaction("rw", db.records, db.pendingRecords, async () => {
    if (!(await db.pendingRecords.get(record.id))) return false;
    const current = await db.records.get(record.id);
    if (!current?.[key]) {
      await db.records.put({ ...record, ...current, [key]: blob, savedAt: new Date().toISOString() });
    }
    return true;
  });
}

async function saveResult(view: GenerationView) {
  const { id, profile, urls } = view;
  if (view.stage === "FAILED") {
    await db.pendingRecords.delete(id);
    return true;
  }
  if (!profile || !urls.image) return false;

  const existing = await db.records.get(id);
  const record: ArchiveRecord = {
    id,
    code: view.code,
    createdAt: view.createdAt,
    savedAt: new Date().toISOString(),
    ingredientIds: view.ingredientIds,
    profile,
  };

  // The bottle and its profile can be archived while the optional files are still generating.
  if (!existing?.image) {
    void navigator.storage?.persist?.().catch(() => {});
    if (!(await saveFile(record, "image", urls.image))) return true;
  }
  const transfers = await Promise.allSettled(
    (["model3d", "mood"] as const).map(async (key) => {
      const url = urls[key];
      if (url && !existing?.[key]) await saveFile(record, key, url);
    }),
  );
  const failed = transfers.find((transfer) => transfer.status === "rejected");
  if (failed) throw failed.reason;

  const done = isSettled(view);
  if (done) await db.pendingRecords.delete(id);
  else await db.pendingRecords.update(id, { error: undefined });
  return done;
}

function RecordGeneration({ id }: { id: string }) {
  const client = useQueryClient();

  useQuery({
    queryKey: ["archive-recording", id],
    queryFn: async () => {
      try {
        const view = await client.fetchQuery({
          ...generationQuery(id),
          staleTime: (query) => query.state.data?.stage === "FAILED" ? 0 : 2000,
        });
        return await saveResult(view);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          await db.pendingRecords.delete(id);
          return true;
        }
        await db.pendingRecords.update(id, {
          error: isQuotaError(error)
            ? "브라우저 저장 공간이 부족해 아카이브에 저장하지 못했습니다."
            : "아카이브에 저장하지 못했습니다. 잠시 후 다시 시도합니다.",
        });
        throw error;
      }
    },
    retry: false,
    refetchInterval: (query) => query.state.error ? 10_000 : query.state.data ? false : 2500,
    refetchIntervalInBackground: true,
  });

  return null;
}

export function ArchiveRecorder() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const subscription = liveQuery(() => db.pendingRecords.toCollection().primaryKeys()).subscribe({
      next: setIds,
      error: () => setIds([]),
    });
    return () => subscription.unsubscribe();
  }, []);

  return ids.map((id) => <RecordGeneration key={id} id={id} />);
}
