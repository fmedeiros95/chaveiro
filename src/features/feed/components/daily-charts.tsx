"use client";

import { useChartTip } from "@/components/hover/chart-tip";
import { useState } from "react";
import type { DayTotals } from "../lib/feed";

const short = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const label = (day: string) => short.format(new Date(day));
const n = (value: number) => value.toLocaleString("pt-BR");

type ChartProps = { title: string; readout: string; legend?: React.ReactNode; days: DayTotals[]; children: React.ReactNode };

function Chart({ title, readout, legend, days, children }: ChartProps) {
  return (
    <section className="grid grid-cols-1 content-start gap-2 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{title}</h2>
        {legend}
      </div>
      <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
        {readout}
      </p>
      {children}
      <div className="flex justify-between text-[0.625rem] text-muted-foreground">
        <span>{label(days[0].day)}</span>
        <span>{label(days.at(-1)!.day)}</span>
      </div>
    </section>
  );
}

const MAX_LISTED = 4;

/** O que mexeu naquele dia. */
function DayDetail({ day }: { day: DayTotals }) {
  const repositories = Object.entries(day.repositories).sort((a, b) => b[1] - a[1]);
  return (
    <div className="grid gap-1">
      <p className="font-medium">
        {label(day.day)}: {n(day.commits)} commit(s)
      </p>
      <p>
        <span className="text-emerald-500">+{n(day.additions)}</span> <span className="text-destructive">-{n(day.deletions)}</span>
      </p>
      {repositories.slice(0, MAX_LISTED).map(([name, count]) => (
        <p key={name} className="flex justify-between gap-4 text-muted-foreground">
          <span className="truncate">{name}</span>
          <span className="tabular-nums">{count}</span>
        </p>
      ))}
      {repositories.length > MAX_LISTED && <p className="text-muted-foreground">e mais {repositories.length - MAX_LISTED}</p>}
    </div>
  );
}

const column = "flex h-full min-w-0 flex-1 flex-col hover:bg-muted/60";

/** Dois gráficos, cada um com seu eixo: contagem de commits e linhas alteradas. */
export function DailyCharts({ days }: { days: DayTotals[] }) {
  const [commitDay, setCommitDay] = useState<DayTotals | null>(null);
  const [lineDay, setLineDay] = useState<DayTotals | null>(null);
  const tip = useChartTip();
  const commits = days.reduce((sum, d) => sum + d.commits, 0);
  const added = days.reduce((sum, d) => sum + d.additions, 0);
  const removed = days.reduce((sum, d) => sum + d.deletions, 0);
  const maxCommits = Math.max(1, ...days.map((d) => d.commits));
  // Mesma escala para cima e para baixo; raiz quadrada para um dia enorme não achatar o resto.
  const maxLines = Math.sqrt(Math.max(1, ...days.flatMap((d) => [d.additions, d.deletions])));
  const height = (value: number, max: number) => (value ? `${Math.max(3, (value / max) * 100)}%` : 0);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Chart title="Commits por dia" days={days} readout={commitDay ? `${label(commitDay.day)}: ${n(commitDay.commits)} commit(s)` : `${n(commits)} no período, pico de ${n(maxCommits)} num dia`}>
        <div className="flex h-24 gap-[2px] border-b" onMouseLeave={() => {
          setCommitDay(null);
          tip.hide();
        }}>
          {days.map((d) => (
            <div key={d.day} className={`${column} justify-end`} onMouseEnter={(e) => {
              setCommitDay(d);
              tip.show(e.currentTarget, <DayDetail day={d} />);
            }}>
              <span className="rounded-t-[4px] bg-primary" style={{ height: height(d.commits, maxCommits) }} />
            </div>
          ))}
        </div>
      </Chart>
      <Chart
        title="Linhas por dia"
        days={days}
        readout={lineDay ? `${label(lineDay.day)}: +${n(lineDay.additions)} e -${n(lineDay.deletions)}` : `+${n(added)} e -${n(removed)} no período (escala comprimida)`}
        legend={
          <span className="flex gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-sm bg-emerald-500" /> entrou
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-sm bg-destructive" /> saiu
            </span>
          </span>
        }
      >
        <div className="flex h-24 gap-[2px]" onMouseLeave={() => {
          setLineDay(null);
          tip.hide();
        }}>
          {days.map((d) => (
            <div key={d.day} className={column} onMouseEnter={(e) => {
              setLineDay(d);
              tip.show(e.currentTarget, <DayDetail day={d} />);
            }}>
              <span className="flex h-1/2 items-end border-b">
                <span className="w-full rounded-t-[4px] bg-emerald-500" style={{ height: height(Math.sqrt(d.additions), maxLines) }} />
              </span>
              <span className="flex h-1/2 items-start pt-[2px]">
                <span className="w-full rounded-b-[4px] bg-destructive" style={{ height: height(Math.sqrt(d.deletions), maxLines) }} />
              </span>
            </div>
          ))}
        </div>
      </Chart>
      {tip.node}
    </div>
  );
}
