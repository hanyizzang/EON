import type { Metadata } from "next";
import { HomeScroll } from "@/features/home/HomeScroll";
import { HomeFooter, HomeView } from "@/features/home/HomeView";
import styles from "@/features/home/home.module.css";
import { dmSans, notoSansKr, playfairDisplay } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "EON — Digital Botanical Perfumery",
};

export default function Home() {
  return (
    <div className={`${styles.home} ${playfairDisplay.variable} ${dmSans.variable} ${notoSansKr.variable}`}>
      <HomeScroll>
        <HomeView />
      </HomeScroll>
      <HomeFooter />
    </div>
  );
}
