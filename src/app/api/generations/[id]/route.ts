import { NextResponse } from "next/server";
import { missingEnv } from "@/server/env";
import { getOwnedJob, toView } from "@/server/view";

export async function GET(_req: Request, ctx: RouteContext<"/api/generations/[id]">) {
  if (missingEnv().length) return NextResponse.json({ error: "생성 서비스가 설정되지 않았습니다." }, { status: 503 });
  const job = await getOwnedJob((await ctx.params).id);
  if (!job) return NextResponse.json({ error: "작업을 찾을 수 없거나 만료되었습니다." }, { status: 404 });
  return NextResponse.json(await toView(job), { headers: { "cache-control": "no-store" } });
}
