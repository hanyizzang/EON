import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import { TopBar } from "@/components/layout/TopBar";
import "./globals.css";

const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

// 브랜드명·카피는 후보. 확정 전까지 작업명을 사용한다.
export const metadata: Metadata = {
  title: "Botanical Scent Laboratory",
  description: "Shape Your Scent — 미래 식물 연구소의 생성형 향수",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${grotesk.variable} ${plexMono.variable} h-full`}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full">
        <Providers>
          <TopBar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
