"use client";

import { useQuery } from "@tanstack/react-query";
import { trackArchiveGeneration } from "@/lib/db";
import { isSettled, type GenerationView } from "@/lib/generation";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function fetchGeneration(id: string): Promise<GenerationView> {
  const res = await fetch(`/api/generations/${id}`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `상태 조회 실패 (${res.status})`, res.status);
  return body;
}

export function generationQuery(id: string) {
  return { queryKey: ["generation", id], queryFn: () => fetchGeneration(id) };
}

/** 실제 작업 상태 polling. 종결되면 중단한다. */
export function useGeneration(id: string, enabled = true) {
  return useQuery({
    ...generationQuery(id),
    enabled,
    refetchInterval: (q) => (q.state.data && isSettled(q.state.data) ? false : q.state.error ? false : 2500),
    retry: (n, e) => !(e instanceof ApiError && (e.status === 404 || e.status === 503)) && n < 2,
  });
}

export async function requestRetry(id: string) {
  const res = await fetch(`/api/generations/${id}/retry`, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "재시도 요청에 실패했습니다.");
  await trackArchiveGeneration(id).catch(() => {
    // A local storage error must not undo a retry that the server already accepted.
  });
}
