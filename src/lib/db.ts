import type { Profile, Step } from "@/lib/generation";

export type FileKey = "image" | "mood" | "model3d";

/**
 * 생성 기록(R10). Supabase에 저장하고 로그인 없이 브라우저별 익명 ID로 구분한다.
 * id는 향료 조합 키라서 같은 조합은 하나의 결과만 가진다. 파일 필드는 Storage 공개 URL.
 * 결과가 있으면 성공, errors에 있으면 실패, 둘 다 없으면 진행 대상.
 */
export type ArchiveRecord = {
  id: string;
  code: string;
  createdAt: string;
  savedAt: string;
  ingredientIds: string[];
  profile?: Profile;
  image?: string;
  mood?: string;
  model3d?: string;
  meshyTaskId?: string;
  errors?: Partial<Record<Step, string>>;
  /** 누구에게나 보이는 고정 전시 기록. 삭제할 수 없다. */
  showcase?: boolean;
};

/** 고정 전시 기록의 owner. 이 owner의 기록은 모든 브라우저의 아카이브에 함께 보인다. */
export const SHOWCASE_OWNER = "00000000-0000-4000-8000-00000000e0e0";

export const comboKey = (ids: string[]) => [...new Set(ids)].sort().join("_");

export const FILE_NAMES: Record<FileKey, string> = { image: "bottle.png", mood: "moodcut.png", model3d: "model.glb" };

/** 브라우저 익명 ID. localStorage를 지우면 기존 기록에 다시 접근할 수 없다. */
function ownerId() {
  let id = localStorage.getItem("eon-owner");
  if (!id) localStorage.setItem("eon-owner", (id = crypto.randomUUID()));
  return id;
}

/** 기록 API 호출. 실패는 서버가 준 원인 그대로 던진다. */
export async function recordsApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/records${path}`, { ...init, headers: { "x-owner": ownerId(), ...init?.headers } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `요청 실패 (${res.status})`);
  return body as T;
}

/** 같은 조합의 기록이 있으면 그대로, 없으면 새 기록을 만든다. 반환값은 기록 id. */
export const openRecord = (ids: string[]) =>
  recordsApi<{ id: string }>("", { method: "POST", body: JSON.stringify({ id: comboKey(ids) }) }).then((r) => r.id);

/** 다른 출처 URL은 a[download]가 무시되므로 Blob으로 받아 저장한다. */
export async function downloadUrl(src: string, name: string) {
  const url = URL.createObjectURL(await (await fetch(src)).blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
