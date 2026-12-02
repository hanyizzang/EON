import type { Metadata } from "next";
import { DM_Sans, Noto_Sans_KR } from "next/font/google";
import { HomeScroll } from "@/features/home/HomeScroll";
import { HomeFooter, HomeView } from "@/features/home/HomeView";
import styles from "@/features/home/home.module.css";
import { playfairDisplay } from "@/lib/fonts";

const sans = DM_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--home-sans",
  adjustFontFallback: false,
});

const korean = Noto_Sans_KR({
  weight: "variable",
  variable: "--home-korean",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "EON — Digital Botanical Perfumery",
};

export default function Home() {
  return (
    <div className={`${styles.home} ${playfairDisplay.variable} ${sans.variable} ${korean.variable}`}>
      <HomeScroll>
        <HomeView />
      </HomeScroll>
      <HomeFooter />
    </div>
  );
}
