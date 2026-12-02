"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { getIngredient, getPlant } from "@/data/catalog";
import { ApiError, requestRetry, useGeneration } from "@/features/generation/useGeneration";
import { FILE_NAMES, downloadBlob, type FileKey } from "@/lib/db";
import type { AssetState } from "@/lib/generation";
import { useLocalRecord, useObjectUrl } from "./useLocalRecord";

const ModelViewer = dynamic(() => import("./ModelViewer").then((m) => m.ModelViewer), { ssr: false });

function Pending({ state, label, onRetry }: { state?: AssetState; label: string; onRetry?: () => void }) {
  const failed = state?.status === "failed";
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-carbon/40 text-center">
      {!failed && <span className="h-8 w-8 animate-spin rounded-full border border-alloy border-t-light" aria-hidden />}
      <p className="label">{failed ? `${label} FAILED` : `${label} IN PROGRESS`}</p>
      <p className="max-w-xs text-xs text-silver">
        {failed ? state?.error : state ? "생성이 끝나면 자동으로 나타납니다." : "이 기록에는 해당 파일이 없습니다."}
      </p>
      {failed && onRetry && (
        <button onClick={onRetry} className="mt-2 border border-light px-5 py-2 font-mono text-[10px] tracking-[0.2em] text-light hover:bg-light hover:text-void">
          RETRY
        </button>
      )}
    </div>
  );
}

export function ResultView({ id }: { id: string }) {
  const q = useGeneration(id);
  const view = q.data;
  const { record, save } = useLocalRecord(id, view);
  const [tab, setTab] = useState<"image" | "model3d">("image");

  const local = {
    image: useObjectUrl(record?.image),
    mood: useObjectUrl(record?.mood),
    model3d: useObjectUrl(record?.model3d),
  };
  const url = (k: FileKey) => local[k] ?? view?.urls[k];
  const profile = view?.profile ?? record?.profile;
  const code = view?.code ?? record?.code;
  const ingredientIds = view?.ingredientIds ?? record?.ingredientIds ?? [];
  const assets = view?.assets;
  const serverGone = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 503);

  async function retry() {
    try {
      await requestRetry(id);
      await q.refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : "재시도에 실패했습니다.");
    }
  }

  async function download(k: FileKey) {
    const blob = record?.[k] ?? (view?.urls[k] ? await fetch(view.urls[k]!).then((r) => r.blob()) : undefined);
    if (blob) downloadBlob(blob, `${code}-${FILE_NAMES[k]}`);
  }

  if (!profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-10 text-center">
        <p className="label">Result</p>
        {record === undefined || (q.isLoading && !serverGone) ? (
          <p className="text-silver">결과를 불러오는 중…</p>
        ) : (
          <>
            <p className="text-light">{q.error?.message ?? "결과를 찾을 수 없습니다."}</p>
            <p className="max-w-md text-sm text-silver">서버의 임시 결과는 만료될 수 있습니다. 로컬 아카이브에 저장된 기록은 ARCHIVE에서 다시 볼 수 있습니다.</p>
            <Link href="/archive" className="mt-4 font-mono text-[11px] tracking-[0.2em] text-light underline underline-offset-8">
              ARCHIVE
            </Link>
          </>
        )}
      </main>
    );
  }

  const byPlant = new Map<string, string[]>();
  for (const iid of ingredientIds) {
    const ing = getIngredient(iid);
    if (!ing) continue;
    byPlant.set(ing.plantId, [...(byPlant.get(ing.plantId) ?? []), ing.nameEn]);
  }

  return (
    <main className="min-h-screen px-10 pb-24 pt-24">
      <section className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-14">
        {/* 비주얼 */}
        <div>
          <div className="mb-4 flex gap-8" role="tablist" aria-label="결과 보기">
            {(["image", "model3d"] as const).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`font-mono text-[11px] tracking-[0.2em] ${tab === k ? "text-light" : "text-silver hover:text-light"}`}
              >
                {k === "image" ? "ORIGINAL IMAGE" : "3D MODEL"}
                {k === "model3d" && assets?.model3d.status === "running" && <span className="ml-2 animate-pulse">●</span>}
              </button>
            ))}
          </div>
          <div className="hairline relative aspect-square w-full overflow-hidden border bg-carbon/30">
            {tab === "image" &&
              (url("image") ? (
                // eslint-disable-next-line @next/next/no-img-element -- 로컬 Blob/서명 URL
                <img src={url("image")} alt={`${profile.name} 향수병`} className="h-full w-full object-contain" />
              ) : (
                <Pending state={assets?.image} label="IMAGE" onRetry={retry} />
              ))}
            {tab === "model3d" && (url("model3d") ? <ModelViewer url={url("model3d")!} /> : <Pending state={assets?.model3d} label="3D MODEL" onRetry={retry} />)}
          </div>
          {tab === "model3d" && (
            <p className="mt-3 text-[11px] leading-relaxed text-silver/80">
              3D 모델은 원본 이미지로부터 추정한 시각화용 형태입니다. 뒷면·투명·금속 재질이 원본 이미지와 다를 수 있으며 제조 가능성을 보장하지 않습니다.
            </p>
          )}
        </div>

        {/* 정보 */}
        <div className="flex flex-col">
          <p className="label">{code} · Synthesized Scent</p>
          <h1 className="font-display mt-4 text-5xl font-light leading-[1.05] tracking-tight">{profile.name}</h1>
          <p className="mt-2 text-lg text-silver">{profile.nameKo}</p>
          <p className="mt-8 text-[15px] leading-relaxed text-light/85">{profile.description}</p>
          <p className="mt-4 font-mono text-[11px] tracking-wider text-silver">{profile.scentKeywords.join(" · ")}</p>

          <dl className="hairline mt-10 grid grid-cols-2 gap-x-8 gap-y-4 border-t pt-6 text-[13px]">
            {(
              [
                ["Silhouette", profile.designConcept.silhouette],
                ["Material", profile.designConcept.material],
                ["Surface", profile.designConcept.surface],
                ["Mood", profile.designConcept.mood],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="label">{k}</dt>
                <dd className="mt-1 text-light/80">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="hairline mt-8 border-t pt-6">
            <p className="label">Ingredients · {ingredientIds.length}</p>
            <ul className="mt-3 space-y-2 text-[13px]">
              {[...byPlant].map(([pid, names]) => {
                const plant = getPlant(pid)!;
                return (
                  <li key={pid} className="flex gap-3">
                    <span className="w-28 shrink-0" style={{ color: plant.color }}>
                      {plant.nameEn}
                    </span>
                    <span className="text-light/75">{names.join(", ")}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-auto pt-10">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {(["image", "model3d", "mood"] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => download(k)}
                  disabled={!url(k)}
                  className="font-mono text-[11px] tracking-[0.2em] text-light hover:underline disabled:text-alloy disabled:no-underline"
                >
                  ↓ {k === "image" ? "IMAGE" : k === "model3d" ? "GLB" : "MOOD CUT"}
                </button>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-silver" aria-live="polite">
              {save.status === "saving" && "로컬 아카이브에 저장 중…"}
              {save.status === "saved" && "이 브라우저의 아카이브에 저장되었습니다."}
              {save.status === "error" && <span className="text-[#ff9b8a]">{save.message}</span>}
              {save.status === "idle" && record && "이 브라우저의 아카이브에 저장된 기록입니다."}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-silver/70">
              예상 향 설명은 선택한 향료에 대한 디지털 해석이며 실제 향이나 제조를 보장하지 않습니다.
            </p>
            <Link
              href="/blend"
              className="mt-8 inline-flex h-11 items-center border border-light px-8 font-mono text-[12px] tracking-[0.24em] text-light hover:bg-light hover:text-void"
            >
              NEW BLEND
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-24">
        <p className="label mb-4">Mood Cut</p>
        <div className="hairline relative aspect-[3/2] w-full overflow-hidden border">
          {url("mood") ? (
            // eslint-disable-next-line @next/next/no-img-element -- 로컬 Blob/서명 URL
            <img src={url("mood")} alt={`${profile.name} 무드컷`} className="h-full w-full object-cover" />
          ) : (
            <Pending state={assets?.mood} label="MOOD CUT" onRetry={retry} />
          )}
        </div>
      </section>
    </main>
  );
}
