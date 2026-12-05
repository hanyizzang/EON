import { handle } from "@/server/env";
import { deleteRecord, getRecord, ownerOf } from "@/server/records";

export const GET = (req: Request, ctx: RouteContext<"/api/records/[id]">) =>
  handle(async () => Response.json(await getRecord(ownerOf(req), (await ctx.params).id)));

export const DELETE = (req: Request, ctx: RouteContext<"/api/records/[id]">) =>
  handle(async () => {
    await deleteRecord(ownerOf(req), (await ctx.params).id);
    return Response.json({ ok: true });
  });
