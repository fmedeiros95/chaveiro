"use client";

import { Avatar } from "@/components/ui/avatar";
import { ChevronDown, KeyRound } from "lucide-react";
import { useState } from "react";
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
  // No celular a lista começa fechada, para a tela ficar com os repositórios. O filtro ativo continua aparecendo no cabeçalho.
  const [open, setOpen] = useState(false);
  const picked = filters.owner ?? accounts.find((a) => a.id === filters.accountId)?.login ?? null;

  return (
    <aside className="flex flex-col border-b bg-sidebar md:border-r md:border-b-0">
      <h1 className="shrink-0 border-b font-semibold tracking-tight">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="donos-e-contas"
          onClick={() => setOpen((value) => !value)}
          className="flex h-14 w-full items-center gap-2 px-4 text-left md:pointer-events-none"
        >
          <KeyRound className="size-4 shrink-0 text-primary" /> Chaveiro
          <span className="ml-auto min-w-0 truncate text-xs font-normal text-muted-foreground md:hidden">
            {picked ? `Filtro: ${picked}` : open ? "Fechar" : "Contas e donos"}
          </span>
          <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform md:hidden ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </h1>
      <div id="donos-e-contas" className={`${open ? "flex" : "hidden"} min-h-0 max-h-[50dvh] flex-1 flex-col md:flex md:max-h-none`}>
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
                          <Avatar login={owner} className="size-4 rounded!" />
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
      </div>
    </aside>
  );
}
