import { NextResponse } from "next/server";
import { ASSETS } from "@/lib/generation";
import { missingEnv } from "@/server/env";
import { updateJob } from "@/server/storage/redis";
import { getOwnedJob } from "@/server/view";
import { GENERATE_EVENT, inngest } from "@/server/workflows/generate";

/** 실패한 단계만 대기 상태로 되돌려 다시 실행한다. 성공 단계는 워크플로가 건너뛴다. */
export async function POST(_req: Request, ctx: RouteContext<"/api/generations/[id]/retry">) {
  if (missingEnv().length) return NextResponse.json({ error: "생성 서비스가 설정되지 않았습니다." }, { status: 503 });
  const job = await getOwnedJob((await ctx.params).id);
  if (!job) return NextResponse.json({ error: "작업을 찾을 수 없거나 만료되었습니다." }, { status: 404 });
  if (!ASSETS.some((k) => job.assets[k].status === "failed"))
    return NextResponse.json({ error: "재시도할 실패 단계가 없습니다." }, { status: 409 });
  if (job.attempt >= 3) return NextResponse.json({ error: "재시도 횟수를 초과했습니다." }, { status: 429 });

  const updated = await updateJob(job.id, (j) => {
    j.attempt += 1;
    for (const k of ASSETS) if (j.assets[k].status === "failed") j.assets[k] = { status: "pending" };
  });
  await inngest.send({ id: `${job.id}-${updated.attempt}`, name: GENERATE_EVENT, data: { id: job.id } });
  return NextResponse.json({ ok: true }, { status: 202 });
}
