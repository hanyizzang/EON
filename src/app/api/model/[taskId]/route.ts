import { downloadGlb, getModelTask } from "@/server/ai/meshy";
import { handle } from "@/server/env";

export const maxDuration = 120;

/** 진행 중이면 상태 JSON, 완료면 GLB 바이트. */
export const GET = (_req: Request, ctx: RouteContext<"/api/model/[taskId]">) =>
  handle(async () => {
    const task = await getModelTask((await ctx.params).taskId);
    if (task.status === "FAILED" || task.status === "CANCELED") throw new Error(task.task_error?.message || "3D 생성에 실패했습니다.");
    if (task.status !== "SUCCEEDED") return Response.json({ status: task.status, progress: task.progress });
    if (!task.model_urls?.glb) throw new Error("GLB 파일 주소가 없습니다.");
    const glb = await downloadGlb(task.model_urls.glb);
    return new Response(Buffer.from(glb), { headers: { "content-type": "model/gltf-binary" } });
  });
