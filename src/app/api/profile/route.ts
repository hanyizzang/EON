import { analyzeBlend } from "@/server/ai/openai";
import { handle } from "@/server/env";

export const maxDuration = 120;

export const POST = (req: Request) =>
  handle(async () => {
    const { ingredientIds } = (await req.json()) as { ingredientIds: string[] };
    return Response.json(await analyzeBlend(ingredientIds));
  });
