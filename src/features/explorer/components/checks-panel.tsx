import { CircleCheck, CircleDot, CircleSlash, CircleX } from "lucide-react";
import type { Check } from "../lib/pull";
import { panel } from "./panel";

const LOOK = {
  success: { Icon: CircleCheck, color: "text-emerald-500", label: "passou" },
  failure: { Icon: CircleX, color: "text-destructive", label: "falhou" },
  pending: { Icon: CircleDot, color: "text-amber-500", label: "rodando" },
  skipped: { Icon: CircleSlash, color: "text-muted-foreground", label: "pulado" },
};

export function ChecksPanel({ checks }: { checks: Check[] | null }) {
  if (checks === null) return <p className={`${panel} p-4 text-sm text-muted-foreground`}>Não consegui ler os checks do CI.</p>;
  if (checks.length === 0) return <p className={`${panel} p-4 text-sm text-muted-foreground`}>Este pull request não tem checks de CI.</p>;

  const count = (state: Check["state"]) => checks.filter((c) => c.state === state).length;
  const failed = count("failure");
  const summary = failed
    ? `${failed} de ${checks.length} checks falharam`
    : count("pending")
      ? `${count("pending")} check(s) ainda rodando`
      : "Nenhum check falhou";

  return (
    // Abre sozinho quando há algo para olhar.
    <details open={failed > 0} className={panel}>
      <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium">{summary}</summary>
      <ul className="divide-y border-t">
        {checks.map((check, index) => {
          const { Icon, color, label } = LOOK[check.state];
          return (
            <li key={index} className="flex items-center gap-2 px-4 py-2 text-sm">
              <Icon className={`size-4 shrink-0 ${color}`} aria-label={label} />
              <span className="min-w-0 flex-1 truncate">{check.name}</span>
              {check.url && (
                <a href={check.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                  Detalhes
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
