"use client";

import { useEffect, useRef, useState } from "react";
import { db, isQuotaError, type ArchiveRecord, type FileKey } from "@/lib/db";
import type { GenerationView } from "@/lib/generation";

export type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string };

const KEYS: FileKey[] = ["image", "mood", "model3d"];

/**
 * 서버 임시 파일이 만료되기 전에 준비된 자산을 즉시 IndexedDB로 복사한다.
 * 서버 작업이 만료되어도 로컬 기록으로 결과를 다시 볼 수 있다.
 */
export function useLocalRecord(id: string, view: GenerationView | undefined) {
  const [record, setRecord] = useState<ArchiveRecord | null | undefined>(undefined);
  const [save, setSave] = useState<SaveState>({ status: "idle" });
  const busy = useRef(false);

  useEffect(() => {
    db.records.get(id).then((r) => setRecord(r ?? null), () => setRecord(null));
  }, [id]);

  const readyKeys = view ? KEYS.filter((k) => view.urls[k]).join(",") : "";

  useEffect(() => {
    if (!view?.profile || record === undefined || busy.current) return;
    const missing = KEYS.filter((k) => view.urls[k] && !record?.[k]);
    if (record && missing.length === 0) return;
    busy.current = true;
    (async () => {
      await navigator.storage?.persist?.().catch(() => {});
      setSave({ status: "saving" });
      const next: ArchiveRecord = record ? { ...record } : {
        id,
        code: view.code,
        createdAt: view.createdAt,
        savedAt: new Date().toISOString(),
        ingredientIds: view.ingredientIds,
        profile: view.profile!,
      };
      for (const k of missing) {
        const res = await fetch(view.urls[k]!);
        if (!res.ok) throw new Error(`파일을 내려받지 못했습니다 (${res.status})`);
        next[k] = await res.blob();
      }
      next.savedAt = new Date().toISOString();
      await db.records.put(next);
      setRecord({ ...next });
      setSave({ status: "saved" });
    })()
      .catch((e) =>
        setSave({
          status: "error",
          message: isQuotaError(e)
            ? "브라우저 저장 공간이 부족해 로컬 기록에 저장하지 못했습니다. 다운로드로 보관하거나 아카이브의 오래된 기록을 정리해 주세요."
            : `로컬 저장 실패: ${e instanceof Error ? e.message : e}`,
        }),
      )
      .finally(() => {
        busy.current = false;
      });
    // readyKeys가 바뀔 때(새 자산 준비)만 다시 저장 — 서명 URL 갱신으로는 재실행하지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyKeys, !!view?.profile, record === undefined]);

  return { record, save };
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
