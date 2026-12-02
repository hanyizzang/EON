import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/server/env";

const COOKIE = "lab_sid";

const sign = (id: string) => createHmac("sha256", env("SESSION_SECRET")).update(id).digest("base64url");

function verify(raw: string | undefined): string | null {
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** 현재 익명 세션 ID. 없으면 null. */
export async function getSession(): Promise<string | null> {
  return verify((await cookies()).get(COOKIE)?.value);
}

/** 익명 세션을 보장한다(HttpOnly 서명 쿠키). 로그인 아님. */
export async function ensureSession(): Promise<string> {
  const existing = await getSession();
  if (existing) return existing;
  const id = randomUUID();
  (await cookies()).set(COOKIE, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return id;
}
