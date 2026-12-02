import "server-only";
import { Redis } from "@upstash/redis";
import type { AssetKey, AssetState, Profile } from "@/lib/generation";
import { LIMITS, env } from "@/server/env";

let client: Redis | null = null;
export const redis = () =>
  (client ??= new Redis({ url: env("UPSTASH_REDIS_REST_URL"), token: env("UPSTASH_REDIS_REST_TOKEN") }));

/** 서버 임시 작업 상태(만료됨). 사용자 영구 기록은 브라우저 IndexedDB. */
export type Job = {
  id: string;
  owner: string;
  code: string;
  createdAt: string;
  ingredientIds: string[];
  assets: Record<AssetKey, AssetState>;
  profile?: Profile;
  meshyTaskId?: string;
  attempt: number;
};

const key = (id: string) => `gen:${id}`;

export async function getJob(id: string): Promise<Job | null> {
  return (await redis().get<Job>(key(id))) ?? null;
}

export async function saveJob(job: Job) {
  await redis().set(key(job.id), job, { ex: LIMITS.jobTtlSeconds });
}

export async function updateJob(id: string, fn: (j: Job) => void): Promise<Job> {
  const job = await getJob(id);
  if (!job) throw new Error(`작업 ${id}이 만료되었거나 존재하지 않습니다.`);
  fn(job);
  await saveJob(job);
  return job;
}

export const setAsset = (id: string, asset: AssetKey, state: AssetState) =>
  updateJob(id, (j) => {
    j.assets[asset] = state;
  });
