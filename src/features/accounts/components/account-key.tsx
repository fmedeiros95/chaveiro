"use client";

import { RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { syncAccountAction } from "@/features/sync/actions";
import type { ActionResult } from "@/lib/action-result";
import { accountColor } from "../account-color";
import { removeAccountAction } from "../actions";
import type { Account } from "../types";

type Props = { account: Account; count: number; selected: boolean; onSelect: () => void };

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export function AccountKey({ account, count, selected, onSelect }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const color = accountColor(account.id);

  const run = (action: () => Promise<ActionResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  };

  const notice = error ?? account.warning;

  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="key-tag flex w-full items-center gap-3 py-2.5 pr-3 pl-5 text-left transition-colors"
        style={{
          background: selected ? color : `color-mix(in oklab, ${color} 34%, var(--card))`,
          color: selected ? "var(--card)" : "var(--foreground)",
        }}
      >
        <span className="key-hole shrink-0" style={{ boxShadow: `0 0 0 3px ${color}` }} />
        <span className="min-w-0 flex-1 truncate font-semibold">{account.login}</span>
        <span className="tabular-nums">{count}</span>
      </button>
      <div className="flex items-center gap-1 pl-5 text-xs text-muted-foreground">
        <span className="flex-1">
          {pending
            ? "Trabalhando…"
            : account.syncedAt
              ? `Atualizada em ${dateFormat.format(new Date(account.syncedAt))}`
              : "Ainda não sincronizada"}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={pending}
          aria-label={`Sincronizar ${account.login}`}
          title="Sincronizar"
          onClick={() => run(() => syncAccountAction(account.id))}
        >
          <RefreshCw className={pending ? "animate-spin" : ""} />
        </Button>
        <Dialog>
          <DialogTrigger
            render={<Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Remover ${account.login}`} title="Remover" />}
          >
            <Trash2 />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remover {account.login}?</DialogTitle>
              <DialogDescription>
                O token e a lista salva desta conta são apagados deste computador. No GitHub nada muda; para invalidar o
                token, revogue por lá.
              </DialogDescription>
            </DialogHeader>
            <DialogClose render={<Button variant="destructive" size="lg" onClick={() => run(() => removeAccountAction(account.id))} />}>
              Remover conta
            </DialogClose>
          </DialogContent>
        </Dialog>
      </div>
      {notice && (
        <p role={error ? "alert" : undefined} className="flex gap-1.5 pl-5 text-xs text-destructive">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {notice}
        </p>
      )}
    </li>
  );
}
