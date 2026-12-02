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

/** BOTANICAL 카메라 위치 — 상세에서 돌아올 때 복구. */
type BotanicalState = {
  index: number;
  hovered: string | null;
  setIndex: (i: number) => void;
  setHovered: (id: string | null) => void;
};

export const useBotanical = create<BotanicalState>()((set) => ({
  index: 0,
  hovered: null,
  setIndex: (index) => set({ index }),
  setHovered: (hovered) => set({ hovered }),
}));
