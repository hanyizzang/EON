import "server-only";
import { MODELS, env } from "@/server/env";

// https://docs.meshy.ai/en/api/multi-image-to-3d
const MULTI = "https://api.meshy.ai/openapi/v1/multi-image-to-3d";
// 이전 기록의 단일 이미지 작업을 계속 조회하기 위해 남겨 둔다.
const SINGLE = "https://api.meshy.ai/openapi/v1/image-to-3d";
/** 다각도 작업 ID 접두어. 접두어가 없으면 이전 단일 이미지 작업이다. */
const MULTI_PREFIX = "mv_";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${env("MESHY_API_KEY")}`, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Meshy ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

const dataUri = (png: Uint8Array) => `data:image/png;base64,${Buffer.from(png).toString("base64")}`;

/** 형상은 불투명 다각도 참조(정면 먼저)로, 색·재질은 원본 연출 이미지로 만든다. */
export async function createModelTask(shapeViews: Uint8Array[], original: Uint8Array): Promise<string> {
  const { result } = await call<{ result: string }>(MULTI, {
    method: "POST",
    body: JSON.stringify({
      image_urls: shapeViews.map(dataUri),
      texture_image_url: dataUri(original),
      ai_model: MODELS.meshy,
      should_texture: true,
      enable_pbr: true,
      // latest는 기본으로 리메시를 하지 않아 원본 메시(약 150만 삼각형, 40MB대)가 나와 Storage 50MB 한도에 걸린다.
      should_remesh: true,
      target_polycount: 100_000,
      target_formats: ["glb"],
    }),
  });
  return MULTI_PREFIX + result;
}

export type MeshyTask = {
  status: "PENDING" | "IN_PROGRESS" | "SUCCEEDED" | "FAILED" | "CANCELED";
  progress: number;
  model_urls?: { glb?: string };
  task_error?: { message?: string } | null;
};

export const getModelTask = (id: string) =>
  call<MeshyTask>(id.startsWith(MULTI_PREFIX) ? `${MULTI}/${id.slice(MULTI_PREFIX.length)}` : `${SINGLE}/${id}`);

/** Meshy 자산 URL은 만료되므로 완료 시 서버가 받아 검증 후 브라우저로 넘긴다. */
export async function downloadGlb(url: string): Promise<Uint8Array> {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`GLB 다운로드 실패 ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  // GLB 매직 넘버 'glTF' 검증
  if (buf.length < 12 || new TextDecoder().decode(buf.slice(0, 4)) !== "glTF") throw new Error("유효한 GLB 파일이 아닙니다.");
  if (buf.length > 80 * 1024 * 1024) throw new Error("GLB 파일이 허용 크기를 초과했습니다.");
  return buf;
}
