"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useRef } from "react";
import { PLANTS } from "@/data/catalog";
import { useBotanical } from "@/stores";

const BotanicalScene = dynamic(() => import("./BotanicalScene").then((m) => m.BotanicalScene), { ssr: false });

export function BotanicalShell({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const drag = useRef<{ x: number; start: number } | null>(null);

  // 갤러리에서만: 좌우 드래그로 식물 간 이동
  const onPointerDown = (e: React.PointerEvent) => {
    if (id) return;
    drag.current = { x: e.clientX, start: useBotanical.getState().index };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const steps = Math.round((drag.current.x - e.clientX) / 220);
    const next = Math.min(PLANTS.length - 1, Math.max(0, drag.current.start + steps));
    if (next !== useBotanical.getState().index) useBotanical.getState().setIndex(next);
  };
  const end = () => (drag.current = null);

  return (
    <div
      className="fixed inset-0 touch-none select-none"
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
