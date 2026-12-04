"use client";

import { createContext, type RefObject } from "react";

export type ProjectedAnchor = { x: number; y: number; inView: boolean };
export type ReceiveAnchors = (id: string, anchors: readonly ProjectedAnchor[]) => void;

// The scene publishes pixel coordinates without rerendering the cards on each animation frame.
export const SpecimenProjection = createContext<RefObject<ReceiveAnchors | null> | null>(null);
