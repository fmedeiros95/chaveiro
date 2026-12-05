import { CircleCheck, CircleDot } from "lucide-react";
import type { Issue } from "../server/issues";

export function Labels({ labels }: { labels: Issue["labels"] }) {
  return labels.map((label) => (
    <span key={label.name} className="rounded-full border px-2 text-[0.6875rem]" style={{ borderColor: `#${label.color}`, background: `#${label.color}26` }}>
      {label.name}
    </span>
  ));
}

export const StateIcon = ({ state }: { state: Issue["state"] }) =>
  state === "open" ? (
    <CircleDot className="size-4 shrink-0 text-emerald-500" aria-label="aberta" />
  ) : (
    <CircleCheck className="size-4 shrink-0 text-primary" aria-label="fechada" />
  );

