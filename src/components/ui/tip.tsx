"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSyncExternalStore } from "react";

type Props = { label: React.ReactNode; children: React.ReactElement; side?: "top" | "right" | "bottom" | "left" };

// Só dispositivos com mouse de verdade. No toque, o tooltip abre sem querer e cobre os botões ao redor.
const HOVER = "(hover: hover) and (pointer: fine)";
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(HOVER);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const useCanHover = () => useSyncExternalStore(subscribe, () => window.matchMedia(HOVER).matches, () => false);

/** Tooltip curto em volta de um elemento. O filho precisa repassar props (botão, link, span). */
export function Tip({ label, children, side = "top" }: Props) {
  const canHover = useCanHover();
  if (!canHover) return children;
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}
