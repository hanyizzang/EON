import { ArchiveView } from "@/features/archive/ArchiveView";

export const metadata = { title: "ARCHIVE — EON" };

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const preview = process.env.NODE_ENV === "development" && (await searchParams).preview === "1";
  return <ArchiveView preview={preview} />;
}
