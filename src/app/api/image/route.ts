import type { Profile } from "@/lib/generation";
import { generateBottle } from "@/server/ai/openai";
import { handle, png } from "@/server/env";

export const maxDuration = 300;

export const POST = (req: Request) =>
  handle(async () => png(await generateBottle((await req.json()) as Profile)));
