"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db, type ArchiveRecord } from "@/lib/db";
import type { GenerationView } from "@/lib/generation";

type LocalArchive = { id: string; record?: ArchiveRecord; pending?: boolean; error?: string };

/** Reads saved files and queues a directly opened result if it has never been archived. */
export function useLocalRecord(id: string, view: GenerationView | undefined) {
  const [local, setLocal] = useState<LocalArchive>();
  const [queueError, setQueueError] = useState<string>();
  const ready = Boolean(view?.profile && view.urls.image);

  useEffect(() => {
    const subscription = liveQuery(async () => {
      const [record, pending] = await Promise.all([db.records.get(id), db.pendingRecords.get(id)]);
      return { id, record, pending: Boolean(pending), error: pending?.error };
    }).subscribe({
      next: setLocal,
      error: () => setLocal({ id, error: "로컬 아카이브를 읽지 못했습니다." }),
    });
    return () => subscription.unsubscribe();
  }, [id]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    void db.transaction("rw", db.records, db.pendingRecords, async () => {
      const [record, pending] = await Promise.all([db.records.get(id), db.pendingRecords.get(id)]);
      if (!record && !pending) await db.pendingRecords.add({ id });
    }).catch(() => {
      if (active) setQueueError(id);
    });
    return () => { active = false; };
  }, [id, ready]);

  const current = local?.id === id ? local : undefined;
  const error = current?.error ?? (queueError === id ? "로컬 아카이브에 저장할 수 없습니다." : undefined);
  const status = current?.record?.image ? "saved" : current?.pending ? "saving" : "idle";
  const save = error ? { status: "error" as const, message: error } : { status };
  return { record: current ? current.record ?? null : undefined, save };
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
