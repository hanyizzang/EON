import { ResultView } from "@/features/result/ResultView";

export const metadata = { title: "RESULT — Botanical Scent Laboratory" };

export default async function ResultPage({ params }: PageProps<"/result/[id]">) {
  return <ResultView id={(await params).id} />;
}
