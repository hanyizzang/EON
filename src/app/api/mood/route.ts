import type { Profile } from "@/lib/generation";
import { generateMood } from "@/server/ai/openai";
import { handle, png } from "@/server/env";

export const maxDuration = 300;

/** FormData: image(원본 PNG), profile(JSON). */
export const POST = (req: Request) =>
  handle(async () => {
    const form = await req.formData();
    const image = new Uint8Array(await (form.get("image") as Blob).arrayBuffer());
    return png(await generateMood(image, JSON.parse(form.get("profile") as string) as Profile));
  });
