"use client";

import { RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { syncAccountAction } from "@/features/sync/actions";
import type { ActionResult } from "@/lib/action-result";
import { timeAgo } from "@/lib/format";
import { tokenWarning } from "../token-expiry";
import { accountColor } from "../account-color";
import { removeAccountAction } from "../actions";
import type { Account } from "../types";

type Props = { account: Account; count: number; now: number; selected: boolean; onSelect: () => void };

export function AccountItem({ account, count, now, selected, onSelect }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  };

  const expiry = tokenWarning(account.tokenExpiresAt, now);
  const notice = error ?? expiry ?? account.warning;
  const synced = account.syncedAt ? timeAgo(account.syncedAt, now) : "sem dados";

  return (
    <li>
      <div className={`group flex items-center gap-1 rounded-md pr-1 ${selected ? "bg-primary/12" : "hover:bg-muted"}`}>
        <button
          type="button"
          aria-pressed={selected}
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-1.5 text-left"
          title={account.syncedAt ? `Atualizada ${synced}` : "Ainda não sincronizada"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={account.avatarUrl} alt="" className="size-6 rounded-full bg-muted ring-2" style={{ "--tw-ring-color": accountColor(account.id) } as React.CSSProperties} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{account.login}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {pending ? "sincronizando…" : `${count} repos, ${synced}`}
            </span>
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={pending}
          aria-label={`Sincronizar ${account.login}`}
          title="Sincronizar"
          onClick={() => run(() => syncAccountAction(account.id))}
        >
          <RefreshCw className={pending ? "animate-spin" : ""} />
        </Button>
        <Dialog>
          <DialogTrigger
            render={<Button variant="ghost" size="icon-xs" disabled={pending} aria-label={`Remover ${account.login}`} title="Remover" />}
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
        <p role={error ? "alert" : undefined} className="flex gap-1.5 px-2 py-1 text-xs text-destructive">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {notice}
        </p>
      )}
    </li>
  );
}
