import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/server/env";

let client: S3Client | null = null;
const s3 = () =>
  (client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
  }));

export const fileKey = (id: string, name: "image.png" | "mood.png" | "model.glb") => `gen/${id}/${name}`;

/** 비공개 버킷에 저장. 만료는 버킷 lifecycle 규칙(gen/ 접두사, 2일)으로 처리한다. */
export async function putFile(key: string, body: Uint8Array, contentType: string) {
  await s3().send(new PutObjectCommand({ Bucket: env("R2_BUCKET"), Key: key, Body: body, ContentType: contentType }));
}

export async function getFile(key: string): Promise<Uint8Array> {
  const out = await s3().send(new GetObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }));
  return out.Body!.transformToByteArray();
}

/** 소유권 확인 후에만 발급하는 짧은 수명의 다운로드 URL. */
export function signedUrl(key: string) {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }), { expiresIn: 600 });
}
