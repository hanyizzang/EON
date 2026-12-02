import { SynthesisView } from "@/features/synthesis/SynthesisView";

export const metadata = { title: "SYNTHESIS — EON" };

export default async function SynthesisPage({ params }: PageProps<"/synthesis/[id]">) {
  return <SynthesisView id={(await params).id} />;
}
