"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, requestRetry, useGeneration } from "@/features/generation/useGeneration";
import type { AssetKey } from "@/lib/generation";
import { useSelection } from "@/stores";
import type { FusionPhase } from "./FusionScene";

const FusionScene = dynamic(() => import("./FusionScene").then((m) => m.FusionScene), { ssr: false });

const STEP_LABEL: Record<AssetKey, string> = { text: "PROFILE", image: "FORM", model3d: "3D MODEL", mood: "MOOD" };

export function SynthesisView({ id }: { id: string }) {
  const router = useRouter();
  const q = useGeneration(id);
  const fallbackIds = useSelection((s) => s.ids);
  const [intro, setIntro] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const view = q.data;
  const ids = view?.ingredientIds ?? fallbackIds;

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 5200);
    return () => clearTimeout(t);
  }, []);

  const imageReady = view?.assets.image.status === "succeeded";
  const failed = view?.stage === "FAILED";
  const apiError = q.error instanceof ApiError ? q.error : null;

  let phase: FusionPhase = "collection";
  if (apiError || failed) phase = "halted";
  else if (imageReady && !intro) phase = "formation";
  else if (!intro) phase = view?.stage === "GENERATING_IMAGE" ? "fusion" : "reaction";

  // 이미지가 실제로 준비된 뒤에만 결과로 이동
  useEffect(() => {
    if (phase !== "formation") return;
    const t = setTimeout(() => router.replace(`/result/${id}`), 3200);
    return () => clearTimeout(t);
  }, [phase, id, router]);

  const message = apiError
    ? apiError.message
    : failed
      ? `생성이 중단되었습니다 — ${view?.assets.text.error ?? view?.assets.image.error ?? "알 수 없는 오류"}`
      : phase === "collection"
        ? "선택한 향료를 수집하고 있습니다"
        : view?.stage === "GENERATING_IMAGE"
          ? "물질이 융합되어 형태를 이루고 있습니다"
          : phase === "formation"
            ? "새로운 향이 발현되었습니다"
            : "향료의 특성이 서로 반응하고 있습니다";

  async function retry() {
    setRetrying(true);
    try {
      await requestRetry(id);
      await q.refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : "재시도에 실패했습니다.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <main className="fixed inset-0">
      <div className="absolute inset-0">{ids.length > 0 && <FusionScene ingredientIds={ids} phase={phase} />}</div>

      {imageReady && view?.urls.image && (
        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-[2000ms] ${
            phase === "formation" ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 서명 URL 원본 이미지 */}
          <img src={view.urls.image} alt="생성된 향수병" className="h-[62vh] w-auto rounded-sm object-contain" />
        </div>
      )}

      <div className="absolute inset-x-0 top-24 text-center">
        <p className="label">Synthesis · {view?.code ?? "—"}</p>
        <p className="font-display mt-3 text-2xl font-light text-light" aria-live="polite">
          {message}
        </p>
        <p className="mt-2 text-xs text-silver">{ids.length}종의 향료</p>
      </div>

      <div className="absolute inset-x-0 bottom-12 flex flex-col items-center gap-6">
        {view && (
          <ol className="flex gap-10" aria-label="생성 단계">
            {(Object.keys(STEP_LABEL) as AssetKey[]).map((k) => {
              const s = view.assets[k].status;
              return (
                <li key={k} className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      s === "succeeded" ? "bg-light" : s === "running" ? "animate-pulse bg-silver" : s === "failed" ? "bg-[#ff9b8a]" : "bg-alloy"
                    }`}
                  />
                  <span className={s === "pending" ? "text-alloy" : "text-silver"}>{STEP_LABEL[k]}</span>
                </li>
              );
            })}
          </ol>
        )}
        {(failed || apiError) && (
          <div className="flex gap-6">
            {failed && (
              <button
                onClick={retry}
                disabled={retrying}
                className="h-10 border border-light px-6 font-mono text-[11px] tracking-[0.2em] text-light hover:bg-light hover:text-void disabled:opacity-40"
              >
                {retrying ? "RETRYING…" : "RETRY"}
              </button>
            )}
            <Link href="/blend" className="flex h-10 items-center px-6 font-mono text-[11px] tracking-[0.2em] text-silver hover:text-light">
              BACK TO BLEND LAB
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
