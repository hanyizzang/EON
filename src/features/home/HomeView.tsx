"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import styles from "./home.module.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HeroScene = dynamic(() => import("./HeroScene").then((m) => m.HeroScene), { ssr: false });

// 슬로건·카피는 후보이며 확정 전까지 교체 가능하다.
const BOTTLES = [
  "M60 30h20v18c26 8 40 34 40 62 0 40-28 66-50 66S20 150 20 110c0-28 14-54 40-62z",
  "M64 20h12v30l30 36v80c0 8-6 14-14 14H48c-8 0-14-6-14-14V86l30-36z",
  "M58 26h24v20c0 4 30 22 30 70s-24 64-42 64-42-16-42-64 30-66 30-70z",
  "M66 14h8v40c22 6 44 30 44 56 0 18-22 30-48 70C44 140 22 128 22 110c0-26 22-50 44-56z",
];

function BottleSketch({ d, i }: { d: string; i: number }) {
  const hues = ["#9fd8ff", "#c6a8ff", "#d89b4a", "#d8f5a2"];
  return (
    <figure className={styles.bottle}>
      <svg viewBox="0 0 140 200" className="h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`g${i}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor={hues[i]} stopOpacity="0.55" />
            <stop offset="1" stopColor="#08090b" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d={d} fill={`url(#g${i})`} stroke={hues[i]} strokeOpacity="0.6" strokeWidth="0.6" />
      </svg>
      <figcaption className="label mt-4 !text-[9px]">Placeholder · 실제 생성 예시로 교체 예정</figcaption>
    </figure>
  );
}

export function HomeView() {
  const root = useRef<HTMLDivElement>(null);
  const zoom = useRef(0);

  // Lenis는 HOME에서만 사용하고 ScrollTrigger와 동기화한다.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: "[data-hero]",
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (s) => (zoom.current = s.progress),
      });
      gsap.from("[data-hero-line]", { y: 40, opacity: 0, duration: 1.6, stagger: 0.15, ease: "power3.out", delay: 0.3 });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%" } });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      {/* 1. Beyond Nature */}
      <section data-hero className="relative h-[130vh]">
        <div className="sticky top-0 h-screen">
          <div className="absolute inset-0">
            <HeroScene zoom={zoom} />
          </div>
          <div className={styles.vignette} />
          <div className="pointer-events-none absolute inset-x-10 bottom-16 flex items-end justify-between">
            <div>
              <p data-hero-line className="label">
                Beyond Nature
              </p>
              <h1 data-hero-line className="font-display mt-4 text-[clamp(56px,8vw,140px)] font-light leading-[0.92] tracking-[-0.03em]">
                Shape
                <br />
                Your Scent.
              </h1>
            </div>
            <p data-hero-line className="max-w-sm text-right text-[15px] leading-relaxed text-silver">
              자연 너머에서 배양된 디지털 식물, 그 조직에서 추출한 미지의 향료. 향에 형태를 부여하다.
            </p>
          </div>
        </div>
      </section>

      {/* 2. The Laboratory */}
      <section className={`${styles.lab} relative px-10 py-48`}>
        <div className="grid grid-cols-12 gap-10">
          <p data-reveal className="label col-span-3">
            The Laboratory
          </p>
          <div className="col-span-8 col-start-5">
            <h2 data-reveal className="font-display text-[clamp(36px,4vw,64px)] font-light leading-[1.08] tracking-tight">
              We cultivate plants that do not yet exist, and study the scents they might hold.
            </h2>
            <div className="mt-20 grid grid-cols-2 gap-16 text-[15px] leading-[1.9] text-light/75">
              <p data-reveal>
                연구소는 미래의 디지털 식물을 배양하는 공간입니다. 이곳의 식물은 저마다 다른 방식으로 자라고, 결정이 되거나 흐르거나 빛을 품으며 고유한
                조직을 만들어 냅니다.
              </p>
              <p data-reveal>
                우리는 그 조직에서 아직 이름 붙여지지 않은 감각을 찾아 향료로 기록합니다. 향은 형태와 질감, 빛과 움직임으로 번역되어 하나의 물질이 됩니다.
              </p>
            </div>
          </div>
        </div>
        <div className={styles.labLight} aria-hidden />
      </section>

      {/* 3. Shape Your Scent */}
      <section className="relative px-10 pb-48 pt-24">
        <div className="mb-20 flex items-end justify-between gap-10">
          <div>
            <p data-reveal className="label">
              Shape Your Scent
            </p>
            <h2 data-reveal className="font-display mt-4 text-[clamp(36px,4vw,64px)] font-light leading-[1.05] tracking-tight">
              Every blend takes
              <br />
              its own form.
            </h2>
          </div>
          <p data-reveal className="max-w-md text-right text-[15px] leading-relaxed text-silver">
            선택한 향료의 조합은 AI의 해석을 거쳐 단 하나의 향과 향수병으로 발현됩니다. 정해진 병의 형태는 없습니다. 향이 곧 형태가 됩니다.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-10">
          {BOTTLES.map((d, i) => (
            <div data-reveal key={i}>
              <BottleSketch d={d} i={i} />
            </div>
          ))}
        </div>
      </section>

      <footer className="hairline flex justify-between border-t px-10 py-8">
        <p className="label">Botanical Scent Laboratory · working title</p>
        <p className="label">Digital interpretation · Not a manufactured fragrance</p>
      </footer>
    </div>
  );
}
