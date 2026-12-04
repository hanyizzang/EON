import { notFound } from "next/navigation";
import { botanicalPlants, getBotanicalPlant } from "@/features/botanical/botanicalCopy";
import { SpecimenOverlay } from "@/features/botanical/SpecimenOverlay";

export function generateStaticParams() {
  return botanicalPlants.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/botanical/[id]">) {
  const plant = getBotanicalPlant((await params).id);
  return { title: plant ? `${plant.nameEn} — EON` : "Specimen" };
}

export default async function SpecimenPage({ params }: PageProps<"/botanical/[id]">) {
  const { id } = await params;
  if (!getBotanicalPlant(id)) notFound();
  return <SpecimenOverlay id={id} />;
}
