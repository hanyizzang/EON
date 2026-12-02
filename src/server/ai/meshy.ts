import "server-only";
import { MODELS, env } from "@/server/env";

// https://docs.meshy.ai/en/api/image-to-3d
const BASE = "https://api.meshy.ai/openapi/v1/image-to-3d";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${env("MESHY_API_KEY")}`, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Meshy ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

/** 원본 이미지를 data URI로 전달(비공개 R2 URL을 외부에 노출하지 않음). */
export async function createModelTask(png: Uint8Array): Promise<string> {
  const { result } = await call<{ result: string }>(BASE, {
    method: "POST",
    body: JSON.stringify({
      image_url: `data:image/png;base64,${Buffer.from(png).toString("base64")}`,
      ai_model: MODELS.meshy,
      should_texture: true,
      enable_pbr: true,
      target_formats: ["glb"],
    }),
  });
  return result;
}

export type MeshyTask = {
  status: "PENDING" | "IN_PROGRESS" | "SUCCEEDED" | "FAILED" | "CANCELED";
  progress: number;
  model_urls?: { glb?: string };
  task_error?: { message?: string } | null;
};

export const getModelTask = (id: string) => call<MeshyTask>(`${BASE}/${id}`);

/** Meshy 자산 URL은 만료되므로 성공 즉시 내려받아 R2로 옮긴다. */
export async function downloadGlb(url: string): Promise<Uint8Array> {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`GLB 다운로드 실패 ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  // GLB 매직 넘버 'glTF' 검증
  if (buf.length < 12 || new TextDecoder().decode(buf.slice(0, 4)) !== "glTF") throw new Error("유효한 GLB 파일이 아닙니다.");
  if (buf.length > 80 * 1024 * 1024) throw new Error("GLB 파일이 허용 크기를 초과했습니다.");
  return buf;
}
