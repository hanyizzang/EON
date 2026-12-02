import { notFound } from "next/navigation";
import { GlassTest } from "@/features/dev/GlassTest";

// 개발 전용 비교 페이지. 프로덕션에서는 존재하지 않는다.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <GlassTest />;
}
