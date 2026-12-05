"use client";

import { Tip } from "@/components/ui/tip";
import { timeAgo } from "@/lib/format";

const full = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** "há 3 dias", com a data e a hora exatas no tooltip. */
export function TimeAgo({ iso, now, className }: { iso: string; now: number; className?: string }) {
  return (
    <Tip label={full.format(new Date(iso))}>
      <time dateTime={iso} className={className}>
        {timeAgo(iso, now)}
      </time>
    </Tip>
  );
}
