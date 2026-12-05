import { z } from "zod";
import { handle } from "@/server/env";
import { listRecords, openRecord, ownerOf } from "@/server/records";

export const GET = (req: Request) => handle(async () => Response.json(await listRecords(ownerOf(req))));

/** 본문: { id: 향료 조합 키 }. */
export const POST = (req: Request) =>
  handle(async () => {
    const { id } = z.object({ id: z.string().regex(/^[a-z0-9-]+(_[a-z0-9-]+){0,49}$/) }).parse(await req.json());
    return Response.json({ id: await openRecord(ownerOf(req), id) });
  });
