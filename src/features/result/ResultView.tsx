"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import { getIngredient, getPlant } from "@/data/catalog";
import { blendEssenceCopy, blendPlantCopy } from "@/features/blend/blendLibraryCopy";
import { FILE_NAMES, downloadBlob, type FileKey } from "@/lib/db";
import type { Step, StepStatus } from "@/lib/generation";
import { useActiveBlend } from "@/stores";
import { SynthesisScreen } from "./SynthesisScreen";
import { retryStep, stepStatus, useGenerationRunner, useObjectUrl, useRecord } from "./useLocalRecord";

type AssetState = { status: StepStatus; error?: string };

const ModelViewer = dynamic(() => import("./ModelViewer").then((m) => m.ModelViewer), { ssr: false });

const STEPS: Step[] = ["profile", "image", "model3d", "mood"];

function Pending({ state, label, onRetry }: { state?: AssetState; label: string; onRetry?: () => void }) {
  const failed = state?.status === "failed";
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-carbon/40 text-center">
      {!failed && <span className="h-8 w-8 animate-spin rounded-full border border-alloy border-t-light" aria-hidden />}
      <p className="label">{failed ? `${label} FAILED` : `${label} IN PROGRESS`}</p>
      <p className="max-w-xs text-xs text-silver">
        {failed ? state?.error : state?.status === "pending" ? "앞 단계가 끝나면 시작됩니다." : "생성이 끝나면 자동으로 나타납니다."}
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
  const record = useRecord(id);
  useGenerationRunner(record);
  const [tab, setTab] = useState<"image" | "model3d">("image");

  const local = {
    image: useObjectUrl(record?.image),
    mood: useObjectUrl(record?.mood),
    model3d: useObjectUrl(record?.model3d),
  };
  const url = (k: FileKey) => local[k];
  const profile = record?.profile;
  const code = record?.code;
  const ingredientIds = record?.ingredientIds ?? [];
  const asset = (s: Step): AssetState | undefined => record ? { status: stepStatus(record, s), error: record.errors?.[s] } : undefined;
  const retry = (s: Step) => () => void retryStep(id, s);
  const leaveBlend = useActiveBlend((s) => s.set);
  const generating = Boolean(record && STEPS.some((s) => stepStatus(record, s) === "running"));
  // 처음 열었을 때 생성 중이면 전체 대기 화면, 다 끝나면 한 번에 공개. 공개 후 재시도는 칸별 대기로만 보인다.
  const [phase, setPhase] = useState<"init" | "waiting" | "revealed">("init");
  if (phase === "init" && record !== undefined) setPhase(generating ? "waiting" : "revealed");
  const reveal = useCallback(() => setPhase("revealed"), []);

  function download(k: FileKey) {
    const blob = record?.[k];
    if (blob) downloadBlob(blob, `${code}-${FILE_NAMES[k]}`);
  }

  if (phase === "waiting" && record) return <SynthesisScreen record={record} complete={!generating} onDone={reveal} />;

  if (!profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-10 text-center">
        <p className="label">Result{code ? ` · ${code}` : ""}</p>
        {record === undefined ? (
          <p className="text-silver">결과를 불러오는 중…</p>
        ) : record === null ? (
          <>
            <p className="text-light">결과를 찾을 수 없습니다.</p>
            <p className="max-w-md text-sm text-silver">결과는 이 브라우저에만 저장됩니다. BLEND LAB에서 향료를 골라 새로 만들어 주세요.</p>
            <Link href="/blend" className="mt-4 font-mono text-[11px] tracking-[0.2em] text-light underline underline-offset-8">
              BLEND LAB
            </Link>
          </>
        ) : (
          <div className="h-80 w-80">
            <Pending state={asset("profile")} label="SCENT PROFILE" onRetry={retry("profile")} />
          </div>
        )}
      </main>
    );
  }

  const byPlant = new Map<string, string[]>();
  for (const iid of ingredientIds) {
    const ing = getIngredient(iid);
    if (!ing) continue;
    byPlant.set(ing.plantId, [...(byPlant.get(ing.plantId) ?? []), blendEssenceCopy[iid]?.nameEn ?? ing.nameEn]);
  }

  return (
    <main className="min-h-screen px-16 xl:px-24">
      {/* 첫 화면: 비주얼 + 정보가 한 화면에 들어간다. */}
      <section className="grid h-screen grid-cols-[auto_minmax(0,1fr)] gap-10 pb-6 pt-20">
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
                {k === "model3d" && asset("model3d")?.status === "running" && <span className="ml-2 animate-pulse">●</span>}
              </button>
            ))}
          </div>
          <div className="hairline relative aspect-square w-[min(calc(100vh-9rem),44vw)] overflow-hidden border bg-carbon/30">
            {tab === "image" &&
              (url("image") ? (
                // eslint-disable-next-line @next/next/no-img-element -- 로컬 Blob/서명 URL
                <img src={url("image")} alt={`${profile.name} 향수병`} className="h-full w-full object-contain" />
              ) : (
                <Pending state={asset("image")} label="IMAGE" onRetry={retry("image")} />
              ))}
            {tab === "model3d" && (url("model3d") ? <ModelViewer url={url("model3d")!} /> : <Pending state={asset("model3d")} label="3D MODEL" onRetry={retry("model3d")} />)}
          </div>
        </div>

        {/* 정보 */}
        <div className="flex min-h-0 flex-col pt-8">
          <p className="label">{code} · Synthesized Scent</p>
          <h1 className="font-display mt-3 text-4xl font-light leading-[1.05] tracking-tight">{profile.name}</h1>
          <p className="mt-1 text-base text-silver">{profile.nameKo}</p>
          <p className="mt-3 text-[13px] leading-relaxed text-light/85">{profile.description}</p>
          <p className="mt-3 line-clamp-1 font-mono text-[11px] tracking-wider text-silver">{profile.scentKeywords.join(" · ")}</p>

          <dl className="hairline mt-4 grid grid-cols-2 gap-x-8 gap-y-3 border-t pt-4 text-[12px] leading-snug">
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
                <dd className="mt-0.5 line-clamp-1 text-light/80" title={v}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          <div className="hairline mt-4 border-t pt-4">
            <p className="label">Ingredients · {ingredientIds.length}</p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[12px]">
              {[...byPlant].map(([pid, names]) => {
                const plant = getPlant(pid)!;
                return (
                  <li key={pid}>
                    <span className="mr-2" style={{ color: plant.color }}>
                      {blendPlantCopy[pid]?.nameEn ?? plant.nameEn}
                    </span>
                    <span className="text-light/75">{names.join(", ")}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 이전 형식 기록에는 bottleDesign이 없다. */}
          {profile.bottleDesign?.ingredientMapping.length ? (
            <div className="hairline mt-4 border-t pt-4">
              <p className="label">Bottle Design · 향료가 담긴 자리</p>
              {/* 한 화면에 들어가도록 항목마다 두 줄로 줄이고, 전체 문장은 hover로 본다. */}
              <ul className="mt-2 grid grid-cols-2 gap-x-8 gap-y-2 text-[12px] leading-snug text-light/75">
                {profile.bottleDesign.ingredientMapping.map((line) => (
                  <li key={line} className="line-clamp-2" title={line}>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-auto pt-5">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {(["image", "model3d", "mood"] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => download(k)}
                  disabled={!url(k)}
                  className="font-mono text-[11px] tracking-[0.12em] text-light hover:underline disabled:text-alloy disabled:no-underline"
                >
                  ↓ {k === "image" ? "IMAGE" : k === "model3d" ? "GLB" : "MOOD CUT"}
                </button>
              ))}
              <Link
                href="/blend"
                onClick={() => leaveBlend(null)}
                className="ml-auto inline-flex h-9 items-center border border-light px-6 font-mono text-[11px] tracking-[0.24em] text-light hover:bg-light hover:text-void"
              >
                NEW BLEND
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 다음 화면: 무드컷 */}
      <section className="flex h-screen flex-col justify-center py-12">
        <p className="label mx-auto mb-4 w-[min(100%,calc((100vh-8rem)*1.7778))]">Mood Cut</p>
        <div className="hairline relative mx-auto aspect-video w-[min(100%,calc((100vh-8rem)*1.7778))] overflow-hidden border">
          {url("mood") ? (
            // eslint-disable-next-line @next/next/no-img-element -- 로컬 Blob/서명 URL
            <img src={url("mood")} alt={`${profile.name} 무드컷`} className="h-full w-full object-cover" />
          ) : (
            <Pending state={asset("mood")} label="MOOD CUT" onRetry={retry("mood")} />
          )}
        </div>
      </section>
    </main>
  );
}
