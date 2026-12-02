import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { LIMITS } from "@/server/env";
import { redis } from "@/server/storage/redis";

let limits: { session: Ratelimit; ip: Ratelimit; global: Ratelimit } | null = null;

function get() {
  return (limits ??= {
    session: new Ratelimit({ redis: redis(), prefix: "rl:session", limiter: Ratelimit.slidingWindow(LIMITS.perSessionPerHour, "1 h") }),
    ip: new Ratelimit({ redis: redis(), prefix: "rl:ip", limiter: Ratelimit.slidingWindow(LIMITS.perIpPerHour, "1 h") }),
    global: new Ratelimit({ redis: redis(), prefix: "rl:global", limiter: Ratelimit.fixedWindow(LIMITS.globalPerDay, "1 d") }),
  });
}

/** 세션·IP·전체 비용 제한. 초과 시 사유 문자열, 통과 시 null. */
export async function checkLimits(session: string, ip: string): Promise<string | null> {
  const l = get();
  const [s, i, g] = await Promise.all([l.session.limit(session), l.ip.limit(ip), l.global.limit("all")]);
  if (!g.success) return "오늘 연구소의 생성 한도가 모두 소진되었습니다. 내일 다시 시도해 주세요.";
  if (!s.success || !i.success) return "짧은 시간에 너무 많은 생성을 요청했습니다. 잠시 후 다시 시도해 주세요.";
  return null;
}
