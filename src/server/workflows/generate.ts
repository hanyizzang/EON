import "server-only";
import { Inngest } from "inngest";
import { analyzeBlend, generateBottle, generateMood } from "@/server/ai/openai";
import { createModelTask, downloadGlb, getModelTask } from "@/server/ai/meshy";
import { getJob, setAsset, updateJob } from "@/server/storage/redis";
import { fileKey, getFile, putFile } from "@/server/storage/r2";

export const inngest = new Inngest({ id: "botanical-scent-lab" });

export const GENERATE_EVENT = "scent/generation.requested";

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

/**
 * 다단계 생성: 텍스트 → 원본 이미지 → (3D ∥ 무드컷).
 * 각 단계는 이미 성공했으면 건너뛰므로, 재시도 이벤트가 와도 성공 단계는 다시 과금되지 않는다.
 */
export const generateScent = inngest.createFunction(
  {
    id: "generate-scent",
    triggers: [{ event: GENERATE_EVENT }],
    retries: 2,
    concurrency: { limit: 5 },
  },
  async ({ event, step }) => {
    const id = event.data.id as string;
    const job = await step.run("load", () => getJob(id));
    if (!job) return { skipped: "expired" };

    // 1) 향 프로파일
    if (job.assets.text.status !== "succeeded") {
      try {
        await step.run("analyze", async () => {
          await setAsset(id, "text", { status: "running" });
          const profile = await analyzeBlend(job.ingredientIds);
          await updateJob(id, (j) => {
            j.profile = profile;
            j.assets.text = { status: "succeeded" };
          });
        });
      } catch (e) {
        await step.run("analyze-failed", () => setAsset(id, "text", { status: "failed", error: msg(e) }));
        return { failed: "text" };
      }
    }

    // 2) 원본 향수병 이미지
    if (job.assets.image.status !== "succeeded") {
      try {
        await step.run("bottle-image", async () => {
          await setAsset(id, "image", { status: "running" });
          const j = (await getJob(id))!;
          const png = await generateBottle(j.profile!);
          await putFile(fileKey(id, "image.png"), png, "image/png");
          await setAsset(id, "image", { status: "succeeded" });
        });
      } catch (e) {
        await step.run("bottle-image-failed", () => setAsset(id, "image", { status: "failed", error: msg(e) }));
        return { failed: "image" };
      }
    }

    // 3) 병렬: Image-to-3D, 무드컷
    const model3d = async () => {
      if (job.assets.model3d.status === "succeeded") return;
      try {
        const taskId = await step.run("meshy-create", async () => {
          await setAsset(id, "model3d", { status: "running" });
          const png = await getFile(fileKey(id, "image.png"));
          const t = await createModelTask(png);
          await updateJob(id, (j) => void (j.meshyTaskId = t));
          return t;
        });
        let glbUrl: string | undefined;
        for (let i = 0; i < 60 && !glbUrl; i++) {
          await step.sleep(`meshy-wait-${i}`, i < 3 ? "20s" : "10s");
          const t = await step.run(`meshy-poll-${i}`, () => getModelTask(taskId));
          if (t.status === "SUCCEEDED") glbUrl = t.model_urls?.glb;
          if (t.status === "FAILED" || t.status === "CANCELED") throw new Error(t.task_error?.message || "3D 생성 실패");
        }
        if (!glbUrl) throw new Error("3D 생성 시간이 초과되었습니다.");
        await step.run("meshy-store", async () => {
          const glb = await downloadGlb(glbUrl!);
          await putFile(fileKey(id, "model.glb"), glb, "model/gltf-binary");
          await setAsset(id, "model3d", { status: "succeeded" });
        });
      } catch (e) {
        await step.run("meshy-failed", () => setAsset(id, "model3d", { status: "failed", error: msg(e) }));
      }
    };

    const mood = async () => {
      if (job.assets.mood.status === "succeeded") return;
      try {
        await step.run("mood-image", async () => {
          await setAsset(id, "mood", { status: "running" });
          const j = (await getJob(id))!;
          const png = await getFile(fileKey(id, "image.png"));
          const out = await generateMood(png, j.profile!);
          await putFile(fileKey(id, "mood.png"), out, "image/png");
          await setAsset(id, "mood", { status: "succeeded" });
        });
      } catch (e) {
        await step.run("mood-failed", () => setAsset(id, "mood", { status: "failed", error: msg(e) }));
      }
    };

    await Promise.all([model3d(), mood()]);
    return { done: id };
  },
);
