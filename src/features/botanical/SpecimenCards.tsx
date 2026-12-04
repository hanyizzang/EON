"use client";

import { useContext, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { getBotanicalPlant } from "./botanicalCopy";
import { specimenAnnotations } from "./specimenAnnotations";
import { SpecimenProjection, type ProjectedAnchor } from "./specimenProjection";
import styles from "./specimenCards.module.css";

type Specimen = NonNullable<ReturnType<typeof getBotanicalPlant>>;
type ConnectionStart = { x: number; y: number; usable: boolean };

export function SpecimenCards({ plant, footer, layerRef }: {
  plant: Specimen;
  footer: RefObject<HTMLElement | null>;
  layerRef: RefObject<HTMLDivElement | null>;
}) {
  const projectionRef = useContext(SpecimenProjection);
  const annotations = specimenAnnotations[plant.form];
  const cards = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const active = hovered ?? focused;

  useEffect(() => {
    const layer = svg.current;
    const cardList = cards.current;
    const footerNode = footer.current;
    if (!layer || !cardList || !projectionRef) return;
    const wires = [...layer.querySelectorAll("g[data-wire]")].map((group) => ({
      group,
      path: group.querySelector("path")!,
      port: group.querySelector("circle")!,
      marker: group.querySelector("g")!,
    }));
    const cardNodes = [...cardList.querySelectorAll("article")];
    let starts: ConnectionStart[] = [];
    let docked = false;

    function measure() {
      const viewport = layer!.getBoundingClientRect();
      docked = getComputedStyle(cardList!).display === "flex";
      if (docked && footerNode) {
        const bottom = viewport.bottom - footerNode.getBoundingClientRect().top + 12;
        cardList!.style.setProperty("--card-dock-bottom", `${Math.ceil(bottom)}px`);
      }
      const panel = cardList!.getBoundingClientRect();
      starts = cardNodes.map((card, index) => {
        const box = card.getBoundingClientRect();
        const center = box.left + box.width / 2;
        const left = annotations[index].side === "left";
        return {
          x: (docked ? center : left ? box.right : box.left) - viewport.left,
          y: (docked ? box.top : box.top + box.height / 2) - viewport.top,
          usable: !docked || (center >= panel.left && center <= panel.right),
        };
      });
    }

    function draw(id: string, anchors: readonly ProjectedAnchor[]) {
      if (id !== plant.id) return;
      wires.forEach(({ group, path, port, marker }, index) => {
        const start = starts[index];
        const target = anchors[index];
        if (!start?.usable || !target?.inView || (docked && target.y >= start.y)) {
          group.setAttribute("visibility", "hidden");
          return;
        }

        const { x, y } = start;
        const tx = target.x;
        const ty = target.y;
        const dx = tx - x;
        const dy = ty - y;
        const controls = docked
          ? `${x + dx * 0.08} ${y + dy * 0.57}, ${tx - dx * 0.24} ${ty - dy * 0.31}`
          : `${x + dx * 0.57} ${y + dy * 0.04}, ${tx - dx * 0.31} ${ty - dy * 0.19}`;

        path.setAttribute("d", `M ${x} ${y} C ${controls}, ${tx} ${ty}`);
        port.setAttribute("cx", String(x));
        port.setAttribute("cy", String(y));
        marker.setAttribute("transform", `translate(${tx} ${ty})`);
        group.setAttribute("visibility", "visible");
      });
    }

    const observer = new ResizeObserver(measure);
    [layer, cardList, ...cardNodes].forEach((node) => observer.observe(node));
    if (footerNode) observer.observe(footerNode);
    cardList.addEventListener("scroll", measure, { passive: true });
    measure();
    projectionRef.current = draw;
    return () => {
      observer.disconnect();
      cardList.removeEventListener("scroll", measure);
      if (projectionRef.current === draw) projectionRef.current = null;
    };
  }, [annotations, footer, plant.id, projectionRef]);

  return (
    <div ref={layerRef} className={styles.annotations} style={{ "--specimen-accent": plant.color } as CSSProperties}>
      <svg ref={svg} aria-hidden="true" className={styles.wires} data-emphasis={active !== null}>
        {plant.ingredients.map((ingredient, index) => (
          <g key={ingredient.id} data-wire="" data-highlight={active === index} className={styles.wire} visibility="hidden">
            <path pathLength="1" />
            <circle r="2" className={styles.port} />
            <g className={styles.extractionMarker}>
              <circle r="5" className={styles.marker} />
              <circle r="2" className={styles.port} />
            </g>
          </g>
        ))}
      </svg>
      <section ref={cards} aria-label="향료 및 가상 추출 부위" className={styles.cards} onPointerDown={(event) => event.stopPropagation()}>
        {plant.ingredients.map((ingredient, index) => {
          const { side, vertical, inset } = annotations[index];
          const style = { "--card-y": `${vertical}%`, "--card-inset": `${inset}px` } as CSSProperties;

          return (
            <article
              key={ingredient.id}
              className={styles.card}
              data-side={side}
              data-highlight={active === index}
              style={style}
              tabIndex={0}
              onPointerEnter={() => setHovered(index)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setFocused(index)}
              onBlur={() => setFocused(null)}
            >
              <p className={styles.code} lang="en">{ingredient.code}</p>
              <h2 lang="en">{ingredient.nameEn}</h2>
              <p className={styles.korean}>{ingredient.nameKo}</p>
              <p className={styles.description}>{ingredient.description}</p>
              <p className={styles.notes}>{ingredient.keywords.join(" · ")}</p>
              <p className={styles.extraction}><span>가상 추출 부위</span> {ingredient.extraction}</p>
            </article>
          );
        })}
      </section>
    </div>
  );
}
