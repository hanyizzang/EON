"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** BLEND LAB 선택 — 페이지 이동 중 보존(sessionStorage). 생성 후 초기화는 사용자 동작으로만. */
type SelectionState = {
  ids: string[];
  toggle: (id: string) => void;
  clear: () => void;
};

export const useSelection = create<SelectionState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] })),
      clear: () => set({ ids: [] }),
    }),
    { name: "blend-selection", storage: createJSONStorage(() => sessionStorage) },
  ),
);

/** BOTANICAL 정면 식물 — 상세에서 돌아올 때 복구. drag: 드래그 중 회전 오프셋(rad), 장면이 프레임마다 읽는다. */
type BotanicalState = {
  index: number;
  hovered: string | null;
  drag: number;
  setIndex: (i: number) => void;
  setHovered: (id: string | null) => void;
  setDrag: (rad: number) => void;
};

export const useBotanical = create<BotanicalState>()((set) => ({
  index: 0,
  hovered: null,
  drag: 0,
  setIndex: (index) => set({ index }),
  setHovered: (hovered) => set({ hovered }),
  setDrag: (drag) => set({ drag }),
}));

/** BLEND LAB에서 진행 중인 생성 기록 id — 다른 페이지에 갔다 와도 그 결과로 돌아가고, 생성은 전역에서 이어진다. */
type ActiveBlendState = {
  id: string | null;
  set: (id: string | null) => void;
};

export const useActiveBlend = create<ActiveBlendState>()(
  persist((set) => ({ id: null, set: (id) => set({ id }) }), {
    name: "blend-active",
    storage: createJSONStorage(() => sessionStorage),
  }),
);
