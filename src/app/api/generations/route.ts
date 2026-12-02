import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { selectionSchema } from "@/data/catalog";
import { missingEnv } from "@/server/env";
import { checkLimits } from "@/server/security/ratelimit";
import { ensureSession } from "@/server/security/session";
import { saveJob, type Job } from "@/server/storage/redis";
import { GENERATE_EVENT, inngest } from "@/server/workflows/generate";

const bodySchema = z.object({ ingredientIds: selectionSchema });

function researchCode(now: Date) {
  // 연구 코드 형식은 후보(PLB-YYMMDD-XXXX).
  const ymd = now.toISOString().slice(2, 10).replaceAll("-", "");
  return `PLB-${ymd}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

export async function POST(req: Request) {
  const missing = missingEnv();
  if (missing.length) {
    console.error("[generations] missing env:", missing.join(", "));
    return NextResponse.json(
      { error: "생성 서비스가 아직 설정되지 않았습니다. 서버의 API 키 구성이 필요합니다." },
      { status: 503 },
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "향료를 1종 이상, 중복 없이 선택해 주세요." }, { status: 400 });

  const session = await ensureSession();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = await checkLimits(session, ip);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });

  const now = new Date();
  const job: Job = {
    id: randomUUID(),
    owner: session,
    code: researchCode(now),
    createdAt: now.toISOString(),
    ingredientIds: parsed.data.ingredientIds,
    assets: {
      text: { status: "pending" },
      image: { status: "pending" },
      model3d: { status: "pending" },
      mood: { status: "pending" },
    },
    attempt: 0,
  };
  await saveJob(job);
  await inngest.send({ id: `${job.id}-0`, name: GENERATE_EVENT, data: { id: job.id } });
  return NextResponse.json({ id: job.id }, { status: 202 });
}
