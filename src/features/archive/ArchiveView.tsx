"use client";

import { liveQuery } from "dexie";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getIngredient } from "@/data/catalog";
import { blendEssenceCopy } from "@/features/blend/blendLibraryCopy";
import { useObjectUrl } from "@/features/result/useLocalRecord";
import { FILE_NAMES, db, downloadBlob, type ArchiveRecord, type FileKey } from "@/lib/db";
import { playfairDisplay } from "@/lib/fonts";
import styles from "./archive.module.css";

const bottles = {
  liquid: "/eon-home/perfume-lavender-cutout.webp",
  alloy: "/eon-archive/alloy.webp",
  frost: "/eon-archive/frost.webp",
};

type Material = keyof typeof bottles;

const materialByPlant: Partial<Record<string, Material>> = {
  fluid: "liquid",
  alloy: "alloy",
  frost: "frost",
};

type DoneRecord = ArchiveRecord & { profile: NonNullable<ArchiveRecord["profile"]> };

type Scent = {
  code: string;
  name: string;
  createdAt: string;
  essences: string[];
  material: Material;
  record?: DoneRecord;
};

const previewScents = [
  { code: "No. 024", name: "Velis", createdAt: "2026-12-03", ingredientIds: ["frost-01", "frost-03", "frost-05"], material: "frost" },
  { code: "No. 023", name: "Nerune", createdAt: "2026-12-01", ingredientIds: ["alloy-01", "fluid-04", "mist-04"], material: "alloy" },
  { code: "No. 022", name: "Cael", createdAt: "2026-11-28", ingredientIds: ["fluid-01", "fluid-02", "fluid-05"], material: "liquid" },
  { code: "No. 021", name: "Luneth", createdAt: "2026-11-25", ingredientIds: ["frost-02", "frost-04", "mist-05"], material: "frost" },
  { code: "No. 020", name: "Aevor", createdAt: "2026-11-20", ingredientIds: ["alloy-02", "alloy-04", "alloy-05"], material: "alloy" },
  { code: "No. 019", name: "Serin", createdAt: "2026-11-18", ingredientIds: ["fluid-03", "mist-02", "alloy-03"], material: "liquid" },
] satisfies (Omit<Scent, "essences"> & { ingredientIds: string[] })[];

const archiveNotice = "기록은 로그인 없이 이 브라우저에만 저장되며 다른 기기와 동기화되지 않습니다. 데이터 삭제나 저장 공간 부족으로 사라질 수 있으니 중요한 결과는 다운로드해 보관하세요.";
const downloads: [FileKey, string][] = [["image", "Image"], ["model3d", "GLB"], ["mood", "Mood"]];
const dateFormat = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Asia/Seoul" });

function toScent(record: DoneRecord): Scent {
  const essences: string[] = [];
  let material: Material | undefined;
  for (const id of record.ingredientIds) {
    const ingredient = getIngredient(id);
    essences.push(blendEssenceCopy[id]?.nameEn ?? ingredient?.nameEn ?? id);
    material ??= ingredient && materialByPlant[ingredient.plantId];
  }
  return {
    record,
    code: record.code,
    name: record.profile.name,
    createdAt: record.createdAt,
    essences,
    material: material ?? "liquid",
  };
}

function ArchiveCard({ scent, onDelete }: { scent: Scent; onDelete: (record: DoneRecord) => void }) {
  const { record, material } = scent;
  const photo = useObjectUrl(record?.image);
  const date = new Date(scent.createdAt);
  const dateLabel = Number.isNaN(date.getTime()) ? scent.createdAt : dateFormat.format(date).replaceAll("-", ".");

  const content = (
    <>
      <div className={styles.bottle} data-material={material}>
        <Image
          src={photo ?? bottles[material]}
          alt={photo ? `${scent.name} 향수병` : "향수병 예시"}
          fill
          unoptimized
        />
      </div>
      <div className={styles.cardBody}>
        <p className={styles.recordCode}>{scent.code}</p>
        <h2 className={playfairDisplay.className}>{scent.name}</h2>
        <time dateTime={scent.createdAt}>{dateLabel}</time>
        {scent.essences.length > 0 && (
          <p className={styles.essences}>
            {scent.essences.slice(0, 3).join(" / ")}
            {scent.essences.length > 3 && ` / +${scent.essences.length - 3}`}
          </p>
        )}
      </div>
    </>
  );

  return (
    <article className={styles.card}>
      {record ? (
        <>
          <Link className={styles.cardContent} href={`/result/${record.id}`}>{content}</Link>
          <details className={styles.actions}>
            <summary aria-label={`${scent.name} 기록 관리`}>···</summary>
            <div className={styles.actionMenu}>
              {downloads.map(([key, label]) => {
                const file = record[key];
                return file && (
                  <button key={key} type="button" onClick={() => downloadBlob(file, `${record.code}-${FILE_NAMES[key]}`)}>
                    {label} 다운로드
                  </button>
                );
              })}
              <button type="button" onClick={() => onDelete(record)}>기록 삭제</button>
            </div>
          </details>
        </>
      ) : (
        <div className={styles.cardContent}>{content}</div>
      )}
    </article>
  );
}

export function ArchiveView({ preview = false }: { preview?: boolean }) {
  const [records, setRecords] = useState<DoneRecord[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (preview) return;
    // 프로파일과 이미지가 나온 기록만 아카이브에 보인다. 진행 중·실패 기록은 RESULT에서 이어간다.
    const subscription = liveQuery(async () =>
      (await db.records.orderBy("createdAt").reverse().toArray()).filter((r): r is DoneRecord => Boolean(r.profile && r.image))).subscribe({
      next: setRecords,
      error: () => setError("저장된 기록을 불러오지 못했습니다."),
    });
    return () => subscription.unsubscribe();
  }, [preview]);

  async function remove(record: DoneRecord) {
    if (!confirm(`“${record.profile.name}” 기록을 이 브라우저에서 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
    try {
      await db.records.delete(record.id);
      setError(undefined);
    } catch {
      setError("기록을 삭제하지 못했습니다. 다시 시도해 주세요.");
    }
  }

  const scents = preview
    ? previewScents.map<Scent>(({ ingredientIds, ...scent }) => ({
        ...scent,
        essences: ingredientIds.map((id) => blendEssenceCopy[id]?.nameEn ?? id),
      }))
    : records?.map(toScent);
  const populated = Boolean(scents?.length);

  return (
    <main className={`${styles.page}${populated ? ` ${styles.populated}` : ""}`}>
      <header className={styles.intro}>
        <div>
          <p className="label">{populated ? "Archive" : "Archive · Local Records"}</p>
          <h1 className={playfairDisplay.className}>{populated ? "My Fragrance Archive" : "Your Synthesized Scents"}</h1>
        </div>
        <p className={styles.introCopy}>{archiveNotice}</p>
      </header>

      {error && <p className={styles.status} role="alert">{error}</p>}
      {scents?.length ? (
        <section className={styles.grid} aria-label={preview ? "예시 향수 기록" : "저장된 향수 기록"}>
          {scents.map((scent) => <ArchiveCard key={scent.record?.id ?? scent.code} scent={scent} onDelete={remove} />)}
        </section>
      ) : scents ? (
        <div className={styles.empty}>
          <p>아직 저장된 향이 없습니다.</p>
          <Link href="/blend">BLEND LAB에서 첫 향 만들기</Link>
        </div>
      ) : !error && (
        <p className={styles.status} role="status">불러오는 중…</p>
      )}
    </main>
  );
}
