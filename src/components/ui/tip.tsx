"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Props = { label: React.ReactNode; children: React.ReactElement; side?: "top" | "right" | "bottom" | "left" };

/** Tooltip curto em volta de um elemento. O filho precisa repassar props (botão, link, span). */
export function Tip({ label, children, side = "top" }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}
