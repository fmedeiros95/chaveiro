"use client";

import { LoaderCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";

const POLL_MS = 3000;
const MAX_POLLS = 20;

type Props = { savedAt: number; refreshing: boolean; now: number; action: () => Promise<void> };

const clock = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** Diz de quando são os dados e troca por novos sozinho quando chegam. */
export function Freshness({ savedAt, refreshing, now, action }: Props) {
  const router = useRouter();
  const polls = useRef(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!refreshing) {
      polls.current = 0;
      return;
    }
    const timer = setInterval(() => {
      if ((polls.current += 1) > MAX_POLLS) clearInterval(timer);
      else router.refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [refreshing, router]);

  const when = now - savedAt < 86_400_000 ? `às ${clock.format(savedAt)}` : timeAgo(new Date(savedAt).toISOString(), now);

  return (
    <div className="flex items-center gap-2">
      <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {refreshing && <LoaderCircle className="size-3.5 animate-spin text-primary" />}
        {refreshing ? `Mostrando dados de ${when.replace("às ", "")}, atualizando…` : `Dados ${when}`}
      </span>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(action)}>
        <RefreshCw className={pending ? "animate-spin" : ""} /> Atualizar
      </Button>
    </div>
  );
}
