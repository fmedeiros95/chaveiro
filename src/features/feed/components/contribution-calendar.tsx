"use client";

import { Flame } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { level, streaks } from "../lib/feed";
import type { Calendar } from "../server/load-feed";

// Um só matiz, do fraco ao forte: a cor mede quantidade.
const SHADES = ["var(--muted)", ...[30, 52, 76, 100].map((p) => `color-mix(in oklab, var(--primary) ${p}%, var(--muted))`)];
const month = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const full = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" });
const describe = (date: string, count: number) => `${count} contribuição(ões) em ${full.format(new Date(date))}`;

export function ContributionCalendar({ calendars }: { calendars: Calendar[] }) {
  const [login, setLogin] = useState(calendars[0]?.login);
  const [hover, setHover] = useState<string | null>(null);
  const calendar = calendars.find((c) => c.login === login) ?? calendars[0];
  if (!calendar?.days.length) return null;

  const { days } = calendar;
  const max = Math.max(...days.map((d) => d.count));
  // A escala vai até o 90º percentil: um dia fora da curva não apaga os outros.
  const busy = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const ceiling = busy[Math.floor(busy.length * 0.9)] ?? 1;
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const { current, longest } = streaks(days);
  // A primeira semana pode começar no meio: completa com espaços até o domingo.
  const cells = [...Array<null>(new Date(days[0].date).getUTCDay()).fill(null), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">
          {total.toLocaleString("pt-BR")} contribuições no último ano
        </h2>
        {calendars.length > 1 && (
          <Segmented label="Conta" options={calendars.map((c) => ({ value: c.login, label: c.login }))} value={calendar.login} onChange={setLogin} />
        )}
      </div>
      {/* direction rtl faz a rolagem começar no fim, que é o mais recente */}
      <div className="overflow-x-auto pb-1 [direction:rtl]">
        <div className="mx-auto flex w-max gap-[3px] [direction:ltr]" role="img" aria-label={`${total} contribuições no último ano, maior dia com ${max}`} onMouseLeave={() => setHover(null)}>
          {weeks.map((week, w) => {
            const first = week.find(Boolean);
            const previous = weeks[w - 1]?.find(Boolean);
            const newMonth = first && previous && first.date.slice(5, 7) !== previous.date.slice(5, 7);
            return (
              <div key={w} className="grid grid-rows-[1rem_repeat(7,11px)] gap-[3px]">
                <span className="w-[11px] overflow-visible text-[0.625rem] leading-4 whitespace-nowrap text-muted-foreground">
                  {newMonth ? month.format(new Date(first.date)).replace(".", "") : ""}
                </span>
                {week.map((day, d) =>
                  day ? (
                    <span
                      key={day.date}
                      title={describe(day.date, day.count)}
                      onMouseEnter={() => setHover(describe(day.date, day.count))}
                      className="size-[11px] rounded-[3px] hover:outline hover:outline-foreground"
                      style={{ background: SHADES[level(day.count, ceiling)] }}
                    />
                  ) : (
                    <span key={d} />
                  ),
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite">
          {hover ?? (
            <span className="flex items-center gap-1.5">
              <Flame className="size-3.5 text-amber-500" /> {current} dia(s) seguidos, recorde de {longest}
            </span>
          )}
        </span>
        <span className="flex items-center gap-1">
          Menos
          {SHADES.map((shade) => (
            <span key={shade} className="size-[11px] rounded-[3px]" style={{ background: shade }} />
          ))}
          Mais
        </span>
      </div>
    </section>
  );
}
