import "server-only";

const REQUIRED = [
  "OPENAI_API_KEY",
  "MESHY_API_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
  "SESSION_SECRET",
] as const;

/** 누락된 서버 환경 변수. 하나라도 있으면 생성 요청을 명시적으로 거부한다(가짜 성공 금지). */
export function missingEnv(): string[] {
  return REQUIRED.filter((k) => !process.env[k]);
}

export function env(name: (typeof REQUIRED)[number]): string {
  const v = process.env[name];
  if (!v) throw new Error(`환경 변수 ${name}가 설정되지 않았습니다.`);
  return v;
}

// 모델 ID는 PoC에서 공식 문서로 최종 확정한다.
export const MODELS = {
  text: process.env.OPENAI_TEXT_MODEL ?? "gpt-5.5",
  image: process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2",
  meshy: process.env.MESHY_AI_MODEL ?? "latest",
};

// 비용·요청 제한 수치는 미정 — 사용자 결정 전 보수적 기본값.
export const LIMITS = {
  perSessionPerHour: Number(process.env.LIMIT_SESSION_PER_HOUR ?? 3),
  perIpPerHour: Number(process.env.LIMIT_IP_PER_HOUR ?? 6),
  globalPerDay: Number(process.env.LIMIT_GLOBAL_PER_DAY ?? 100),
  jobTtlSeconds: 60 * 60 * 48,
};
