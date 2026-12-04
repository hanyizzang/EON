import { createModelTask } from "@/server/ai/meshy";
import { generateShapeViews } from "@/server/ai/openai";
import { handle } from "@/server/env";

// 형상 참조 이미지 3장 생성(병렬) 후 Meshy 작업 생성까지 기다린다.
export const maxDuration = 300;

/** 본문: 원본 PNG 바이트. 불투명 다각도 형상 참조를 만들어 Meshy 다각도 작업 ID를 돌려준다. */
export const POST = (req: Request) =>
  handle(async () => {
    const original = new Uint8Array(await req.arrayBuffer());
    const views = await generateShapeViews(original);
    return Response.json({ taskId: await createModelTask(views, original) });
  });
