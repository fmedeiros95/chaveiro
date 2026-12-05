import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ansiSegments, type LogBlock, type LogKind, type LogLine } from "../lib/runs";

// Cores do terminal (30–37 e as claras 90–97) em tons que leem bem nos dois temas.
const COLORS: Record<number, string> = {
  30: "text-zinc-500",
  31: "text-red-500",
  32: "text-emerald-500",
  33: "text-amber-500",
  34: "text-blue-500",
  35: "text-fuchsia-500",
  36: "text-cyan-500",
  37: "text-foreground",
  90: "text-zinc-400",
  91: "text-red-400",
  92: "text-emerald-400",
  93: "text-amber-400",
  94: "text-blue-400",
  95: "text-fuchsia-400",
  96: "text-cyan-400",
  97: "text-foreground",
};

const KIND: Record<LogKind, { row: string; label?: string }> = {
  plain: { row: "" },
  command: { row: "text-blue-500" },
  error: { row: "bg-destructive/10 text-destructive", label: "Error:" },
  warning: { row: "bg-amber-500/10 text-amber-600 dark:text-amber-400", label: "Warning:" },
  notice: { row: "text-muted-foreground", label: "Notice:" },
  debug: { row: "text-muted-foreground", label: "Debug:" },
};

const row = "grid grid-cols-[3.5rem_1fr] gap-3 px-2 hover:bg-muted/50";
const number = "select-none text-right text-muted-foreground/60 tabular-nums";

function Text({ text }: { text: string }) {
  return ansiSegments(text).map((s, i) => (
    <span key={i} className={cn(s.color !== null && COLORS[s.color], s.bold && "font-semibold", s.dim && "opacity-60")}>
      {s.text}
    </span>
  ));
}

function Line({ line }: { line: LogLine }) {
  const kind = KIND[line.kind];
  return (
    <div className={cn(row, kind.row)}>
      <span className={number}>{line.n}</span>
      <span className="min-w-0 break-words whitespace-pre-wrap">
        {kind.label && <span className="mr-1.5 font-semibold">{kind.label}</span>}
        <Text text={line.text} />
      </span>
    </div>
  );
}

/** O log no jeito do GitHub: linhas numeradas, grupos recolhidos, erros e cores do terminal. */
export function LogView({ blocks, className }: { blocks: LogBlock[]; className?: string }) {
  return (
    <div className={cn("overflow-auto bg-background py-2 font-mono text-xs leading-5", className)}>
      {blocks.map((block, i) =>
        block.title ? (
          <details key={i} className="group" open={block.lines.some((l) => l.kind === "error")}>
            <summary className={cn(row, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              <span className={number}>{block.title.n}</span>
              <span className="flex min-w-0 items-center gap-1 font-medium">
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                <span className="truncate">
                  <Text text={block.title.text} />
                </span>
              </span>
            </summary>
            {block.lines.map((line) => (
              <Line key={line.n} line={line} />
            ))}
          </details>
        ) : (
          block.lines.map((line) => <Line key={line.n} line={line} />)
        ),
      )}
    </div>
  );
}
