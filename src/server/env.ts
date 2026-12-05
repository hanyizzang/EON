import "server-only";

export function env(name: "OPENAI_API_KEY" | "MESHY_API_KEY" | "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY"): string {
  const v = process.env[name];
  if (!v) throw new Error(`환경 변수 ${name}가 설정되지 않았습니다.`);
  return v;
}

export const MODELS = {
  text: process.env.OPENAI_TEXT_MODEL ?? "gpt-5.5",
  image: process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2",
  meshy: process.env.MESHY_AI_MODEL ?? "latest",
};

/** 라우트 공통: 실패를 가짜 성공으로 바꾸지 않고 원인을 그대로 돌려준다. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    const message = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    console.error("[api]", message);
    return Response.json({ error: message }, { status: 502 });
  }
}

export const png = (bytes: Uint8Array) => new Response(Buffer.from(bytes), { headers: { "content-type": "image/png" } });
