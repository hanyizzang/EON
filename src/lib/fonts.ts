import { DM_Sans, Noto_Sans_KR, Playfair_Display } from "next/font/google";

export const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--home-display",
  adjustFontFallback: false,
});

export const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--home-sans",
  adjustFontFallback: false,
});

export const notoSansKr = Noto_Sans_KR({
  weight: "variable",
  variable: "--home-korean",
  preload: false,
  adjustFontFallback: false,
});
