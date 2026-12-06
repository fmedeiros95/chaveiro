"use client";

import { useSyncExternalStore } from "react";

// Só dispositivos com mouse de verdade. No toque, hover e tooltip abrem sem querer e cobrem os botões ao redor.
const HOVER = "(hover: hover) and (pointer: fine)";

const subscribe = (notify: () => void) => {
  const media = window.matchMedia(HOVER);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/** true quando o dispositivo tem mouse. No servidor e na primeira pintura, assume que não tem. */
export const useCanHover = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(HOVER).matches,
    () => false,
  );
