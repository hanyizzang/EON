"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getIngredient, getPlant } from "@/data/catalog";
import { useObjectUrl } from "@/features/result/useLocalRecord";
import { FILE_NAMES, db, downloadBlob, type ArchiveRecord, type FileKey } from "@/lib/db";

function Card({ r, onDelete }: { r: ArchiveRecord; onDelete: () => void }) {
  const thumb = useObjectUrl(r.image);
  const plants = [...new Set(r.ingredientIds.map((id) => getIngredient(id)?.plantId).filter(Boolean))] as string[];
  return (
    <article className="group">
      <Link href={`/result/${r.id}`} className="hairline relative block aspect-[4/5] overflow-hidden border bg-carbon/40">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- 로컬 Blob
          <img src={thumb} alt={`${r.profile.name} 향수병`} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
        ) : (
          <span className="label absolute inset-0 flex items-center justify-center">NO IMAGE</span>
        )}
      </Link>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="label">{r.code}</p>
          <h2 className="font-display mt-1 text-xl text-light">{r.profile.name}</h2>
          <p className="text-xs text-silver">
            {r.profile.nameKo} · {new Date(r.createdAt).toLocaleDateString("ko-KR")}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-3 text-[11px] text-silver">
            <span>{r.ingredientIds.length}종</span>
            {plants.map((pid) => (
              <span key={pid} style={{ color: getPlant(pid)?.color }}>
                {getPlant(pid)?.nameEn}
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[10px] tracking-[0.18em]">
        {(["image", "model3d", "mood"] as FileKey[]).map((k) =>
          r[k] ? (
            <button key={k} onClick={() => downloadBlob(r[k]!, `${r.code}-${FILE_NAMES[k]}`)} className="text-silver hover:text-light">
              ↓ {k === "image" ? "IMAGE" : k === "model3d" ? "GLB" : "MOOD"}
            </button>
          ) : null,
        )}
        <button onClick={onDelete} className="ml-auto text-silver hover:text-[#ff9b8a]">
          DELETE
        </button>
      </div>
    </article>
  );
}

export function ArchiveView() {
  const [records, setRecords] = useState<ArchiveRecord[] | null>(null);
  const [usage, setUsage] = useState<string>();

  const load = () =>
    db.records
      .orderBy("createdAt")
      .reverse()
      .toArray()
      .then(setRecords, () => setRecords([]));

  useEffect(() => {
    load();
    navigator.storage?.estimate?.().then((e) => {
      if (e.usage != null && e.quota) setUsage(`${(e.usage / 1048576).toFixed(1)} MB / ${(e.quota / 1073741824).toFixed(1)} GB`);
    });
  }, []);

  async function remove(r: ArchiveRecord) {
    if (!confirm(`“${r.profile.name}” 기록을 이 브라우저에서 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
    await db.records.delete(r.id);
    load();
  }

  return (
    <main className="min-h-screen px-10 pb-24 pt-28">
      <header className="mb-14 flex items-end justify-between gap-10">
        <div>
          <p className="label">Archive · Local Records</p>
          <h1 className="font-display mt-3 text-4xl font-light tracking-tight">Your Synthesized Scents</h1>
        </div>
        <p className="max-w-md text-right text-xs leading-relaxed text-silver">
          기록은 로그인 없이 이 브라우저에만 저장되며 다른 기기와 동기화되지 않습니다. 브라우저 데이터 삭제나 저장 공간 부족으로 사라질 수 있으니 중요한 결과는 다운로드해 보관하세요.
          {usage && <span className="mt-1 block font-mono text-[10px] text-silver/70">사용 중 {usage}</span>}
        </p>
      </header>

      {records === null ? (
        <p className="text-silver">불러오는 중…</p>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-start gap-6 py-20">
          <p className="text-light">아직 저장된 향이 없습니다.</p>
          <Link href="/blend" className="font-mono text-[11px] tracking-[0.2em] text-light underline underline-offset-8">
            BLEND LAB에서 첫 향 만들기
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-x-10 gap-y-16 2xl:grid-cols-4">
          {records.map((r) => (
            <Card key={r.id} r={r} onDelete={() => remove(r)} />
          ))}
        </div>
      )}
    </main>
  );
}
