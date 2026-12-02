import "server-only";
import { deriveStage, type GenerationView } from "@/lib/generation";
import { getSession } from "@/server/security/session";
import { getJob, type Job } from "@/server/storage/redis";
import { fileKey, signedUrl } from "@/server/storage/r2";

/** 소유권을 검증한 작업만 반환. 다른 세션의 작업은 존재 여부도 드러내지 않는다. */
export async function getOwnedJob(id: string): Promise<Job | null> {
  const [session, job] = await Promise.all([getSession(), getJob(id)]);
  if (!session || !job || job.owner !== session) return null;
  return job;
}

export async function toView(job: Job): Promise<GenerationView> {
  const urls: GenerationView["urls"] = {};
  if (job.assets.image.status === "succeeded") urls.image = await signedUrl(fileKey(job.id, "image.png"));
  if (job.assets.mood.status === "succeeded") urls.mood = await signedUrl(fileKey(job.id, "mood.png"));
  if (job.assets.model3d.status === "succeeded") urls.model3d = await signedUrl(fileKey(job.id, "model.glb"));
  return {
    id: job.id,
    code: job.code,
    createdAt: job.createdAt,
    ingredientIds: job.ingredientIds,
    stage: deriveStage(job.assets),
    assets: job.assets,
    profile: job.profile,
    urls,
  };
}
