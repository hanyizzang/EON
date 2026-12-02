import { BotanicalShell } from "@/features/botanical/BotanicalShell";

// BOTANICAL ↔ SPECIMEN이 하나의 Canvas를 공유해 카메라 접근 연출이 끊기지 않게 한다.
export default function BotanicalLayout({ children }: LayoutProps<"/botanical">) {
  return <BotanicalShell>{children}</BotanicalShell>;
}
