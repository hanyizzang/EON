import { notFound } from "next/navigation";
import { GlassTest } from "@/features/dev/GlassTest";

// 개발 전용 비교 페이지. 프로덕션에서는 존재하지 않는다.
// ?m=fire 처럼 다른 식물도 단독으로 렌더해 비교한다
export default async function Page({ searchParams }: PageProps<"/dev/glass">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { m } = await searchParams;
  return <GlassTest model={typeof m === "string" ? m : "glass"} />;
}
