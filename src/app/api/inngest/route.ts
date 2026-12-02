import { serve } from "inngest/next";
import { generateScent, inngest } from "@/server/workflows/generate";

// 로컬 개발: `npx inngest-cli@latest dev` 실행 후 INNGEST_DEV=1
export const maxDuration = 300;
export const { GET, POST, PUT } = serve({ client: inngest, functions: [generateScent] });
