"use client";

import { Tip } from "@/components/ui/tip";
import { CircleCheck, CircleDot, CircleX } from "lucide-react";
import type { CiState } from "@/features/repositories/types";

const STATES = {
  success: { Icon: CircleCheck, label: "CI passando", color: "text-emerald-500" },
  failure: { Icon: CircleX, label: "CI quebrado", color: "text-destructive" },
  pending: { Icon: CircleDot, label: "CI rodando", color: "text-amber-500" },
};

export function CiBadge({ state }: { state: CiState | null }) {
  if (!state) return null;
  const { Icon, label, color } = STATES[state];
  return (
    <Tip label={`${label} na branch padrão`}>
      <span className="shrink-0">
        <Icon className={`size-3.5 ${color}`} aria-label={label} />
      </span>
    </Tip>
  );
}
