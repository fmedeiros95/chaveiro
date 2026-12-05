import { CircleCheck, CircleDot, CircleSlash, CircleX } from "lucide-react";
import type { RunState } from "../lib/runs";

const LOOK = {
  success: { Icon: CircleCheck, color: "text-emerald-500", label: "passou" },
  failure: { Icon: CircleX, color: "text-destructive", label: "falhou" },
  pending: { Icon: CircleDot, color: "text-amber-500", label: "rodando" },
  skipped: { Icon: CircleSlash, color: "text-muted-foreground", label: "pulado ou cancelado" },
};
export function State({ state }: { state: RunState }) {
  const { Icon, color, label } = LOOK[state];
  return <Icon className={`size-4 shrink-0 ${color}`} aria-label={label} />;
}

