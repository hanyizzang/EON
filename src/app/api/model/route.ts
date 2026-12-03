import { createModelTask } from "@/server/ai/meshy";
import { handle } from "@/server/env";

/** 본문: 원본 PNG 바이트. Meshy 작업 ID를 돌려준다. */
export const POST = (req: Request) =>
  handle(async () => Response.json({ taskId: await createModelTask(new Uint8Array(await req.arrayBuffer())) }));
