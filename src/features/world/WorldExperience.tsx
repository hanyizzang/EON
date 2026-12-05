"use client";

import "lenis/dist/lenis.css";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import homeStyles from "@/features/home/home.module.css";
import styles from "./world.module.css";
import { BLOOM, CHAPTERS, CULTIVATE, ESSENCE, EXITS, FORM, GATE, HALL, OBSERVE, SEED } from "./worldCopy";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const src = (name: string) => `/eon-world/${name}.webp`;
function ChapterHead({ index, className = "" }: { index: number; className?: string }) {
  const c = CHAPTERS[index];
  return (
    <header className={`${styles.head} ${className}`}>
      <p className={styles.kicker} lang="en">
        <span>{c.numeral}</span> — {c.ko}
      </p>
      <h2 className={homeStyles.serif} lang="en">{c.en}</h2>
    </header>
  );
}

function Quote({ text }: { text: string }) {
  return (
    <blockquote className={styles.quote}>
      {text.split("\n").map((line) => (
        <p key={line}>
          {line.split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span data-quote-word>{word}</span></Fragment>)}
        </p>
      ))}
    </blockquote>
  );
}

export function WorldExperience() {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const instance = new Lenis({ lerp: 0.075 });
    lenis.current = instance;
    instance.stop();
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      instance.destroy();
    };
  }, []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to("[data-gate-slit]", { opacity: 0.8, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.fromTo("[data-gate-img]", { scale: 1.06, filter: "brightness(0.5)" }, { scale: 1, filter: "brightness(1)", duration: 1.6, ease: "power2.out", clearProps: "filter" });
      gsap.from("[data-gate-copy]", { opacity: 0, y: 14, duration: 1.2, delay: 0.5, ease: "power2.out" });

      for (const el of gsap.utils.toArray<HTMLElement>("[data-reveal]")) {
        gsap.from(el, { opacity: 0, y: 48, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 86%" } });
      }
      for (const el of gsap.utils.toArray<HTMLElement>("[data-drift]")) {
        gsap.fromTo(el, { yPercent: -9 }, { yPercent: 9, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      }

      // I. The hall slowly comes out of the dark while the narration is spoken line by line.
      gsap.timeline({ scrollTrigger: { trigger: "#hall", start: "top top", end: "+=260%", pin: true, scrub: 1.2 } })
        .fromTo("[data-hall-img]", { scale: 1.25, opacity: 0.3, filter: "brightness(0.6) blur(6px)" }, { scale: 1, opacity: 1, filter: "brightness(0.95) blur(0px)", duration: 4, ease: "none" })
        .from("[data-hall-line]", { opacity: 0, y: 30, filter: "blur(6px)", stagger: 0.8, duration: 0.7 }, 0.3);

      // III. The seed hangs in the dark; the one sentence that matters surfaces word group by word group.
      gsap.timeline({ scrollTrigger: { trigger: "[data-seed-stage]", start: "top top", end: "+=170%", pin: true, scrub: 1.2 } })
        .fromTo("[data-seed-img]", { scale: 1.25, filter: "brightness(0.4)" }, { scale: 1, filter: "brightness(1)", duration: 3, ease: "none" })
        .from("[data-seed-stage] [data-quote-word]", { opacity: 0, y: 24, filter: "blur(10px)", stagger: 0.35, duration: 0.6 }, 0.6);

      // IV. Conditions change one at a time and the sprout answers each.
      const conditions = gsap.utils.toArray<HTMLElement>("[data-condition]");
      const looks = [
        "brightness(1.25) saturate(0.55) contrast(0.95) hue-rotate(0deg) blur(0px)",
        "brightness(0.75) saturate(0.85) contrast(1.25) hue-rotate(-28deg) blur(0px)",
        "brightness(1.05) saturate(1.3) contrast(0.9) hue-rotate(12deg) blur(1.5px)",
      ];
      const grow = gsap.timeline({ scrollTrigger: { trigger: "[data-cultivate-stage]", start: "top top", end: "+=320%", pin: true, scrub: 1.2 } });
      grow.fromTo("[data-cultivate-img]", { filter: "brightness(0.5) saturate(0.8) contrast(1) hue-rotate(0deg) blur(0px)" }, { filter: looks[0], duration: 1 });
      conditions.forEach((el, i) => {
        grow.to(el, { opacity: 1, duration: 0.4 }, i * 1.4 + 0.2);
        if (i > 0) grow.to("[data-cultivate-img]", { filter: looks[i], duration: 1 }, i * 1.4);
        if (i < conditions.length - 1) grow.to(el, { opacity: 0.22, duration: 0.4 }, (i + 1) * 1.4);
      });
      grow.fromTo("[data-mist]", { opacity: 0 }, { opacity: 1, duration: 1 }, 2.8);

      // VII. The bottle forms behind the title.
      const formStage = gsap.timeline({ scrollTrigger: { trigger: "[data-form-stage]", start: "top top", end: "+=120%", pin: true, scrub: 1.2 } });
      formStage.fromTo("[data-form-img]", { scale: 1.2, filter: "brightness(0.35)" },  { scale: 1, filter: "brightness(0.95)", ease: "none", duration: 1 }, 0);

      // II. Each photo is unveiled from the bottom as it scrolls into view.
      for (const el of gsap.utils.toArray<HTMLElement>("[data-matter]")) {
        gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%", end: "top 40%", scrub: 1 } });
        gsap.fromTo(el.querySelector("img"), { scale: 1.45 }, { scale: 1.2, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%", end: "top 40%", scrub: 1 } });
      }

      // VII. The title surfaces word by word as the stage settles.
      formStage.from("[data-final-word]", { opacity: 0, y: 40, filter: "blur(12px)", stagger: 0.25, duration: 0.5, ease: "power2.out" }, 0.1);
    });

  }, { scope: root });

  // One-shot transition: the door seam opens into light, then the hall. The gate unmounts afterwards.
  const enter = () => {
    gsap.timeline({
      onComplete: () => {
        setEntered(true);
        lenis.current?.start();
        ScrollTrigger.refresh();
      },
    })
      .to("[data-gate-copy]", { opacity: 0, y: 12, duration: 0.6, ease: "power2.in" })
      .to("[data-gate-slit]", { opacity: 1, scaleX: 6, duration: 0.7, ease: "power2.out" }, 0.3)
      .to("[data-gate-img]", { scale: 1.9, duration: 2.4, ease: "power3.in" }, 0.5)
      .to("[data-gate-slit]", { scaleX: 900, duration: 1.6, ease: "expo.in" }, 1)
      .to("[data-gate]", { opacity: 0, duration: 1, ease: "power1.out" }, 2.5)
      .from("[data-hall-head]", { opacity: 0, y: 30, filter: "blur(6px)", duration: 1.4, ease: "power2.out" }, 2.7);
  };

  return (
    <div ref={root} className={styles.world}>
      {!entered && (
        <div className={styles.gate} data-gate>
          <div className={styles.gateFrame} data-gate-img>
            <Image src={src("entrance")} alt="빛이 새어 나오는 연구소의 닫힌 문" fill unoptimized priority />
            <span className={styles.gateSlit} data-gate-slit aria-hidden="true" />
          </div>
          <div className={styles.gateCopy} data-gate-copy>
            <p className={styles.kicker} lang="en">{GATE.label}</p>
            <button type="button" className={styles.enter} onClick={enter} autoFocus lang="en">
              <span>{GATE.enter}</span>
            </button>
          </div>
        </div>
      )}

      <main>
        {/* I. The Silent Hall */}
        <section id="hall" className={styles.stage}>
          <div className={styles.media}>
            <Image src={src("hall")} alt="어두운 배양실에 늘어선 유리 배양 챔버와, 그 안에서 빛나는 투명한 꽃들" fill unoptimized sizes="100vw" data-hall-img />
          </div>
          <div className={styles.shadeLeft} />
          <div className={styles.hallCopy}>
            <div data-hall-head><ChapterHead index={0} /></div>
            <div className={styles.narration}>
              {HALL.map((line, i) => (
                <p key={line} data-hall-line className={i === 0 || i === HALL.length - 1 ? styles.spoken : undefined}>{line}</p>
              ))}
            </div>
          </div>
        </section>

        {/* II. Observe */}
        <section id="observe" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={1} /></div>
            <div className={styles.narration} data-reveal>
              {OBSERVE.intro.map((line, i) => <p key={line} className={i === 0 ? styles.spoken : undefined}>{line}</p>)}
            </div>
          </div>
          <div className={styles.matters}>
            {OBSERVE.matters.map((m) => (
              <figure key={m.en} className={styles.matter}>
                <div className={styles.matterImage} data-matter>
                  <Image src={src(m.image)} alt="" fill unoptimized sizes="40vw" data-drift />
                </div>
                <figcaption data-reveal>
                  <p className={styles.kicker} lang="en">{m.en}</p>
                  <h3>{m.ko}</h3>
                  <p>{m.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className={styles.coda} data-reveal>{OBSERVE.outro}</p>
        </section>

        {/* III. The Seed */}
        <section id="seed" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={2} /></div>
            <div className={styles.narration} data-reveal>
              {SEED.body.map((line, i) => <p key={line} className={i === 0 ? styles.spoken : undefined}>{line}</p>)}
            </div>
          </div>
        </section>
        <section className={styles.stage} data-seed-stage>
          <div className={styles.media}>
            <Image src={src("seed")} alt="어두운 유리 용기 안에 떠 있는, 정해진 모양이 없는 빛의 씨앗" fill unoptimized sizes="100vw" data-seed-img />
          </div>
          <div className={styles.shadeCenter} />
          <Quote text={SEED.quote} />
        </section>

        {/* IV. Cultivate */}
        <section id="cultivate" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={3} /></div>
            <div className={styles.narration} data-reveal>
              {CULTIVATE.body.map((line, i) => <p key={line} className={i === 0 ? styles.spoken : undefined}>{line}</p>)}
            </div>
          </div>
        </section>
        <section className={styles.stage} data-cultivate-stage>
          <div className={`${styles.media} ${styles.mediaLeft}`}>
            <Image src={src("sprout")} alt="원통형 배양 챔버 안에서 위로 뻗어 자라는 빛의 새싹" fill unoptimized sizes="100vw" data-cultivate-img />
          </div>
          <div className={styles.mist} data-mist aria-hidden="true" />
          <div className={styles.shadeRight} />
          <ol className={styles.conditions} aria-label="배양 조건">
            {CULTIVATE.conditions.map((c) => (
              <li key={c.en} data-condition>
                <p className={styles.kicker} lang="en">{c.en}</p>
                <h3>{c.ko}</h3>
                <p>{c.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className={styles.chapterTail}>
          <div className={`${styles.narrationWide} ${styles.tight}`} data-reveal>
            {CULTIVATE.outro.map((line, i) => <p key={line} className={i === CULTIVATE.outro.length - 1 ? styles.spoken : undefined}>{line}</p>)}
          </div>
        </section>

        {/* V. Bloom */}
        <section id="bloom" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={4} /></div>
            <div className={styles.narration} data-reveal>
              {BLOOM.map((line, i) => <p key={line} className={i === 0 ? styles.spoken : undefined}>{line}</p>)}
            </div>
          </div>
        </section>

        {/* VI. Essence */}
        <section id="essence" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={5} /></div>
            <div className={styles.narration} data-reveal>
              {ESSENCE.body.map((line, i) => <p key={line} className={i === 0 ? styles.spoken : undefined}>{line}</p>)}
              <p>{ESSENCE.words}</p>
            </div>
          </div>
        </section>

        {/* VII. Form */}
        <section id="form" className={styles.chapter}>
          <div className={styles.split}>
            <div data-reveal><ChapterHead index={6} /></div>
            <div className={styles.narration} data-reveal>
              <p className={styles.spoken}>{FORM.lead}</p>
              {FORM.body.map((line) => <p key={line}>{line}</p>)}
            </div>
          </div>
        </section>
        <section className={styles.stage} data-form-stage>
          <div className={styles.media}>
            <Image src={src("form")} alt="흩날리는 빛의 꽃잎으로부터 형태를 갖춰 가는 유리 향수병" fill unoptimized sizes="100vw" data-form-img />
          </div>
          <div className={styles.shadeCenter} />
          <div className={styles.final}>
            <h2 className={homeStyles.serif} lang="en">
              <span data-final-word>Shape</span> <span data-final-word>Your</span> <em data-final-word>Scent.</em>
            </h2>
          </div>
        </section>
        <section className={styles.exit}>
          <nav className={styles.next} aria-label="다음 탐색">
            {EXITS.map((x) => (
              <Link key={x.href} href={x.href} className={styles.door}>
                <Image src={src(x.image)} alt="" fill unoptimized sizes="50vw" />
                <span className={styles.doorBody}>
                  <span className={styles.kicker} lang="en">{x.kicker}</span>
                  <strong className={homeStyles.serif} lang="en">{x.title}</strong>
                  <span className={styles.doorText}>{x.text}</span>
                  <span className={styles.doorArrow} aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </nav>
        </section>
      </main>
    </div>
  );
}
