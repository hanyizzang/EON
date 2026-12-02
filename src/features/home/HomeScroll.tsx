"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createHeroFlowerMotion } from "./heroFlowerMotion";

export function HomeScroll({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const home = root.current;
    if (!home || !("IntersectionObserver" in window)) return;

    const reveals = home.querySelectorAll<HTMLElement>("[data-scroll-reveal]");
    const hero = home.querySelector<HTMLElement>("[data-scroll-hero]");
    const flower = hero?.querySelector("img");
    const flowerCanvas = hero?.querySelector("canvas");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flowerMotion: ReturnType<typeof createHeroFlowerMotion> = null;
    let initialized = false;
    let heroVisible = false;

    const updateBreeze = () => {
      const active = heroVisible && !document.hidden && !reducedMotion.matches;
      hero?.toggleAttribute("data-breeze-active", active);

      if (active && !initialized && flowerCanvas && flower?.complete && flower.naturalWidth) {
        initialized = true;
        flowerMotion = createHeroFlowerMotion(flowerCanvas, flower);
      }
      flowerMotion?.setActive(active);
    };

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === hero) {
          heroVisible = entry.isIntersecting;
          updateBreeze();
        } else if (entry.target instanceof HTMLElement) {
          if (!entry.isIntersecting) entry.target.dataset.revealState = "waiting";
          else if (entry.intersectionRatio >= .10) entry.target.dataset.revealState = "visible";
        }
      }
    }, { threshold: [0, .10] });

    for (const element of reveals) {
      const { top, bottom } = element.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight) element.dataset.revealState = "waiting";
      observer.observe(element);
    }

    if (hero) observer.observe(hero);
    flower?.addEventListener("load", updateBreeze);
    reducedMotion.addEventListener("change", updateBreeze);
    document.addEventListener("visibilitychange", updateBreeze);

    return () => {
      observer.disconnect();
      flower?.removeEventListener("load", updateBreeze);
      reducedMotion.removeEventListener("change", updateBreeze);
      document.removeEventListener("visibilitychange", updateBreeze);
      flowerMotion?.dispose();
      hero?.removeAttribute("data-breeze-active");
      for (const element of reveals) delete element.dataset.revealState;
    };
  }, []);

  return <main id="top" ref={root}>{children}</main>;
}
