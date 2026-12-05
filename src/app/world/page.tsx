import type { Metadata } from "next";
import homeStyles from "@/features/home/home.module.css";
import { WorldExperience } from "@/features/world/WorldExperience";
import { dmSans, notoSansKr, playfairDisplay } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "World — EON",
};

export default function WorldPage() {
  return (
    <div className={`${homeStyles.home} ${playfairDisplay.variable} ${dmSans.variable} ${notoSansKr.variable}`}>
      <WorldExperience />
    </div>
  );
}
