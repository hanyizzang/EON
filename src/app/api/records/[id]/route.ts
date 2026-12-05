import { handle } from "@/server/env";
import { SHOWCASE_OWNER } from "@/lib/db";
import { deleteRecord, getRecord, ownerOf } from "@/server/records";

/** 내 기록이 없으면 고정 전시 기록을 읽기 전용으로 돌려준다. */
export const GET = (req: Request, ctx: RouteContext<"/api/records/[id]">) =>
  handle(async () => {
    const id = (await ctx.params).id;
    return Response.json((await getRecord(ownerOf(req), id)) ?? (await getRecord(SHOWCASE_OWNER, id)));
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/records/[id]">) =>
  handle(async () => {
    await deleteRecord(ownerOf(req), (await ctx.params).id);
    return Response.json({ ok: true });
  });
