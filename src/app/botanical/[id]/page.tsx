import { notFound } from "next/navigation";
import { PLANTS, getPlant } from "@/data/catalog";
import { SpecimenOverlay } from "@/features/botanical/SpecimenOverlay";

export function generateStaticParams() {
  return PLANTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/botanical/[id]">) {
  const plant = getPlant((await params).id);
  return { title: plant ? `${plant.nameEn} — Botanical Scent Laboratory` : "Specimen" };
}

export default async function SpecimenPage({ params }: PageProps<"/botanical/[id]">) {
  const { id } = await params;
  if (!getPlant(id)) notFound();
  return <SpecimenOverlay id={id} />;
}
