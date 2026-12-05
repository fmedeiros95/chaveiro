"use client";

import { KeyRound } from "lucide-react";
import { AccountItem } from "@/features/accounts/components/account-item";
import { AddAccountDialog } from "@/features/accounts/components/add-account-dialog";
import type { Account } from "@/features/accounts/types";
import type { Filters, Owner, OwnerKind } from "../lib/catalog";
import type { Repository } from "../types";

const SECTIONS: { kind: OwnerKind; title: string }[] = [
  { kind: "own", title: "Pessoal" },
  { kind: "org", title: "Organizações" },
  { kind: "collaboration", title: "Colaborações" },
];

type Props = {
  accounts: Account[];
  repositories: Repository[];
  owners: Owner[];
  filters: Filters;
  now: number;
  onChange: (change: Partial<Filters>) => void;
};

export function Sidebar({ accounts, repositories, owners, filters, now, onChange }: Props) {
  return (
    <aside className="flex max-h-[45dvh] flex-col border-b bg-sidebar md:max-h-none md:border-r md:border-b-0">
      <h1 className="flex h-14 shrink-0 items-center gap-2 border-b px-4 font-semibold tracking-tight">
        <KeyRound className="size-4 text-primary" /> Chaveiro
      </h1>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <ul className="grid grid-cols-1 gap-0.5">
          {accounts.map((account) => (
            <AccountItem
              key={account.id}
              account={account}
              now={now}
              count={repositories.filter((r) => r.access.some((a) => a.accountId === account.id)).length}
              selected={filters.accountId === account.id}
              onSelect={() => onChange({ accountId: filters.accountId === account.id ? null : account.id, owner: null })}
            />
          ))}
        </ul>
        <nav aria-label="Donos dos repositórios">
          {SECTIONS.map(({ kind, title }) => {
            const items = owners.filter((o) => o.kind === kind);
            if (items.length === 0) return null;
            return (
              <section key={kind} className="mt-4">
                <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">{title}</h2>
                <ul>
                  {items.map(({ owner, count }) => (
                    <li key={owner}>
                      <button
                        type="button"
                        aria-pressed={filters.owner === owner}
                        onClick={() => onChange({ owner: filters.owner === owner ? null : owner })}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted aria-pressed:bg-primary/12 aria-pressed:font-medium"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`https://github.com/${owner}.png?size=40`} alt="" loading="lazy" className="size-4 rounded bg-muted" />
                        <span className="min-w-0 flex-1 truncate">{owner}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </nav>
      </div>
      <div className="shrink-0 border-t p-2 [&_button]:w-full">
        <AddAccountDialog />
      </div>
    </aside>
  );
}
