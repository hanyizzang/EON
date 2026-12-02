"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useRef } from "react";
import { PLANTS } from "@/data/catalog";
import { useBotanical } from "@/stores";

const BotanicalScene = dynamic(() => import("./BotanicalScene").then((m) => m.BotanicalScene), { ssr: false });

export function BotanicalShell({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const drag = useRef<number | null>(null);

  // 갤러리: 드래그로 링 회전, 놓으면 가장 가까운 식물로 정렬. 상세: 드래그로 식물 회전, 놓으면 원위치
  const onPointerDown = (e: React.PointerEvent) => (drag.current = e.clientX);
  const onPointerMove = (e: React.PointerEvent) => {
    if (drag.current !== null) useBotanical.getState().setDrag((drag.current - e.clientX) * 0.004);
  };
  const end = () => {
    if (drag.current === null) return;
    drag.current = null;
    const { index, drag: d, setIndex, setDrag } = useBotanical.getState();
    if (!id) setIndex((((index + Math.round(d / ((Math.PI * 2) / PLANTS.length))) % PLANTS.length) + PLANTS.length) % PLANTS.length);
    setDrag(0);
  };

  return (
    <div
      className="fixed inset-0 touch-none select-none bg-black"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerLeave={end}
    >
      <div className="absolute inset-0">
        <BotanicalScene />
      </div>
      <div className="pointer-events-none absolute inset-0">{children}</div>
    </div>
  );
}
