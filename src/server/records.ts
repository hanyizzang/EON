import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { ArchiveRecord, FileKey } from "@/lib/db";
import { FILE_NAMES, SHOWCASE_OWNER } from "@/lib/db";
import type { Step } from "@/lib/generation";
import { env } from "@/server/env";

const BUCKET = "records";

let client: ReturnType<typeof createClient> | undefined;
const sb = () =>
  (client ??= createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } }));

type Row = {
  owner: string;
  id: string;
  code: string;
  created_at: string;
  saved_at: string;
  ingredient_ids: string[];
  profile: ArchiveRecord["profile"] | null;
  image: string | null;
  mood: string | null;
  model3d: string | null;
  meshy_task_id: string | null;
  errors: Partial<Record<Step, string>>;
};

const toRecord = (r: Row): ArchiveRecord => ({
  id: r.id,
  code: r.code,
  createdAt: r.created_at,
  savedAt: r.saved_at,
  ingredientIds: r.ingredient_ids,
  profile: r.profile ?? undefined,
  image: r.image ?? undefined,
  mood: r.mood ?? undefined,
  model3d: r.model3d ?? undefined,
  meshyTaskId: r.meshy_task_id ?? undefined,
  errors: r.errors,
  ...(r.owner === SHOWCASE_OWNER && { showcase: true }),
});

/** 요청 헤더의 익명 브라우저 ID. 로그인이 없으므로 이 값이 곧 기록 접근 권한이다. */
export function ownerOf(req: Request): string {
  const owner = z.uuid().safeParse(req.headers.get("x-owner"));
  if (!owner.success) throw new Error("브라우저 ID가 올바르지 않습니다.");
  return owner.data;
}

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(`DB: ${error.message}`);
  return data;
}

/** 고정 전시 기록 순서(Delyra·Ilunea·Melora·Aureon·Olyra·Nuvora·Nuvella). 목록에 없는 고정 기록은 그 뒤에 최신순. */
const SHOWCASE_ORDER = [
  "alloy-03_frost-03_frost-04_frost-05",
  "alloy-01_alloy-02_filament-03_fluid-01_fluid-04_fluid-05_mist-03_orbit-02_veil-03_veil-04",
  "alloy-05_lumen-01_lumen-02_lumen-03_lumen-04_lumen-05_orbit-04_orbit-05_resin-04_resin-05",
  "alloy-02_orbit-02_porous-02_veil-02_veil-04",
  "fluid-02_fluid-03_porous-03_resin-01_resin-03",
  "alloy-02_filament-03_fluid-04_orbit-02_veil-03_veil-04",
  "fluid-02_fluid-03_frost-02_mist-02_orbit-03_porous-01_porous-03_porous-04_resin-01_resin-03",
];
const showcaseRank = (id: string) => {
  const i = SHOWCASE_ORDER.indexOf(id);
  return i < 0 ? SHOWCASE_ORDER.length : i;
};

/** 내 기록(최신순) 뒤에 고정 전시 기록을 붙인다. 같은 조합을 내가 만들었으면 내 기록만 남긴다. */
export async function listRecords(owner: string) {
  const rows = check(
    await sb().from("records").select().in("owner", [owner, SHOWCASE_OWNER]).order("created_at", { ascending: false }),
  ) as Row[];
  const mine = rows.filter((r) => r.owner === owner);
  const ids = new Set(mine.map((r) => r.id));
  return [...mine, ...rows.filter((r) => r.owner === SHOWCASE_OWNER && !ids.has(r.id)).sort((x, y) => showcaseRank(x.id) - showcaseRank(y.id))].map(toRecord);
}

export async function getRecord(owner: string, id: string) {
  const row = check(await sb().from("records").select().eq("owner", owner).eq("id", id).maybeSingle());
  return row ? toRecord(row as Row) : null;
}

/** 같은 조합의 기록이 있으면 그대로 두고 id를 돌려준다. */
export async function openRecord(owner: string, id: string) {
  const ymd = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  check(
    await sb()
      .from("records")
      .upsert(
        // 연구 코드 형식은 후보
        { owner, id, code: `PLB-${ymd}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`, ingredient_ids: id.split("_") } as never,
        { onConflict: "owner,id", ignoreDuplicates: true },
      ),
  );
  return id;
}

export type RecordPatch = Partial<Pick<Row, "profile" | "image" | "mood" | "model3d" | "meshy_task_id" | "errors">>;

export async function patchRecord(owner: string, id: string, patch: RecordPatch) {
  const row = check(
    await sb()
      .from("records")
      .update({ ...patch, saved_at: new Date().toISOString() } as never)
      .eq("owner", owner)
      .eq("id", id)
      .select()
      .single(),
  );
  return toRecord(row as unknown as Row);
}

const CONTENT_TYPES: Record<FileKey, string> = { image: "image/png", mood: "image/png", model3d: "model/gltf-binary" };

/** 파일을 Storage에 올리고 공개 URL을 돌려준다. */
export async function uploadFile(owner: string, id: string, key: FileKey, bytes: Uint8Array) {
  const path = `${owner}/${id}/${FILE_NAMES[key]}`;
  check(await sb().storage.from(BUCKET).upload(path, bytes, { contentType: CONTENT_TYPES[key], upsert: true }));
  return sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** 내려받기용: 저장된 공개 URL의 원본 바이트. */
export async function readFile(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`저장된 파일을 읽지 못했습니다 (${res.status}).`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function deleteRecord(owner: string, id: string) {
  check(await sb().storage.from(BUCKET).remove(Object.values(FILE_NAMES).map((f) => `${owner}/${id}/${f}`)));
  check(await sb().from("records").delete().eq("owner", owner).eq("id", id));
}
