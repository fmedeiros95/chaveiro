"use client";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Tip } from "@/components/ui/tip";
import { RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { syncAccountAction } from "@/features/sync/actions";
import type { ActionResult } from "@/lib/action-result";
import { formatDate, timeAgo } from "@/lib/format";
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
        <HoverCard>
        <HoverCardTrigger delay={350} render={<button
          type="button"
          aria-pressed={selected}
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-1.5 text-left"
        />}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={account.avatarUrl} alt="" className="size-6 rounded-full bg-muted ring-2" style={{ "--tw-ring-color": accountColor(account.id) } as React.CSSProperties} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{account.login}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {pending ? "sincronizando…" : `${count} repos, ${synced}`}
            </span>
          </span>
        </HoverCardTrigger>
        <HoverCardContent side="right" align="start" className="w-64 p-3">
          <p className="mb-2 font-medium">{account.login}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">Repositórios</dt>
            <dd>{count}</dd>
            <dt className="text-muted-foreground">Sincronizada</dt>
            <dd>{account.syncedAt ? synced : "nunca"}</dd>
            <dt className="text-muted-foreground">Token</dt>
            <dd>{account.tokenExpiresAt ? `expira em ${formatDate(account.tokenExpiresAt)}` : "sem expiração"}</dd>
            <dt className="text-muted-foreground">Host SSH</dt>
            <dd className="font-mono break-all">{account.sshHost}</dd>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Clique para filtrar a lista por esta conta.</p>
        </HoverCardContent>
        </HoverCard>
        <Tip label="Sincronizar agora">
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={pending}
          aria-label={`Sincronizar ${account.login}`}
          onClick={() => run(() => syncAccountAction(account.id))}
        >
          <RefreshCw className={pending ? "animate-spin" : ""} />
        </Button>
        </Tip>
        <Dialog>
          <Tip label="Remover conta">
          <DialogTrigger
            render={<Button variant="ghost" size="icon-xs" disabled={pending} aria-label={`Remover ${account.login}`} />}
          >
            <Trash2 />
          </DialogTrigger>
          </Tip>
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
