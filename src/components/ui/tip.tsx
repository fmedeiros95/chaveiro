"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCanHover } from "@/lib/use-can-hover";

type Props = { label: React.ReactNode; children: React.ReactElement; side?: "top" | "right" | "bottom" | "left" };

/** Tooltip curto em volta de um elemento. O filho precisa repassar props (botão, link, span). No toque, não aparece. */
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
