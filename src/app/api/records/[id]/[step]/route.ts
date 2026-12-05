import type { ArchiveRecord } from "@/lib/db";
import type { Step } from "@/lib/generation";
import { createModelTask, downloadGlb, getModelTask } from "@/server/ai/meshy";
import { analyzeBlend, generateBottle, generateMood, generateShapeViews } from "@/server/ai/openai";
import { handle } from "@/server/env";
import { getRecord, ownerOf, patchRecord, readFile, uploadFile, type RecordPatch } from "@/server/records";

// 이미지 생성·형상 참조 3장 + Meshy 작업 생성까지 한 요청에서 기다린다.
export const maxDuration = 300;

type Run = (owner: string, r: ArchiveRecord) => Promise<RecordPatch>;

const RUN: Record<Step, Run> = {
  profile: async (_o, r) => ({ profile: await analyzeBlend(r.ingredientIds) }),
  image: async (o, r) => ({ image: await uploadFile(o, r.id, "image", await generateBottle(r.profile!)) }),
  mood: async (o, r) => ({ mood: await uploadFile(o, r.id, "mood", await generateMood(await readFile(r.image!), r.profile!)) }),
  // 한 번 호출에 작업 생성 또는 상태 조회 한 번. 브라우저가 완료될 때까지 반복 호출한다.
  model3d: async (o, r) => {
    if (!r.meshyTaskId) {
      const original = await readFile(r.image!);
      return { meshy_task_id: await createModelTask(await generateShapeViews(original), original) };
    }
    const task = await getModelTask(r.meshyTaskId);
    if (task.status === "FAILED" || task.status === "CANCELED") throw new Error(task.task_error?.message || "3D 생성에 실패했습니다.");
    if (task.status !== "SUCCEEDED") return {};
    if (!task.model_urls?.glb) throw new Error("GLB 파일 주소가 없습니다.");
    return { model3d: await uploadFile(o, r.id, "model3d", await downloadGlb(task.model_urls.glb)) };
  },
};

const NEEDS: Record<Step, (r: ArchiveRecord) => boolean> = {
  profile: () => true,
  image: (r) => Boolean(r.profile),
  mood: (r) => Boolean(r.image),
  model3d: (r) => Boolean(r.image),
};

/** 단계 하나를 실행하고 결과나 오류를 저장한 뒤 갱신된 기록을 돌려준다. ?retry=1은 이전 오류를 지우고 다시 실행한다. */
export const POST = (req: Request, ctx: RouteContext<"/api/records/[id]/[step]">) =>
  handle(async () => {
    const owner = ownerOf(req);
    const { id, step } = await ctx.params;
    if (!(step in RUN)) return Response.json({ error: "알 수 없는 단계입니다." }, { status: 404 });
    const s = step as Step;
    let r = await getRecord(owner, id);
    if (!r) return Response.json({ error: "기록이 없습니다." }, { status: 404 });
    if (new URL(req.url).searchParams.has("retry")) {
      const { [s]: _, ...errors } = r.errors ?? {};
      r = await patchRecord(owner, id, { errors, ...(s === "model3d" ? { meshy_task_id: null } : {}) });
    }
    if (r[s] || r.errors?.[s] || !NEEDS[s](r)) return Response.json(r);
    try {
      const patch = await RUN[s](owner, r);
      return Response.json(Object.keys(patch).length ? await patchRecord(owner, id, patch) : r);
    } catch (e) {
      const message = (e instanceof Error ? e.message : String(e)).slice(0, 300);
      console.error("[step]", s, message);
      // 다른 단계의 동시 갱신을 덮지 않도록 최신 오류 목록에 더한다.
      const latest = await getRecord(owner, id);
      return Response.json(await patchRecord(owner, id, { errors: { ...latest?.errors, [s]: message } }));
    }
  });
