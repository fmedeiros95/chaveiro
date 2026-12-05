"use client";

import { Building2, Search, User } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountKey } from "@/features/accounts/components/account-key";
import { AddAccountDialog } from "@/features/accounts/components/add-account-dialog";
import type { Account } from "@/features/accounts/types";
import { filterRepositories, groupByOwner, listOwners, type Filters, type Visibility } from "../lib/catalog";
import type { Organization, Repository } from "../types";
import { RepositoryRow } from "./repository-row";

type Props = { accounts: Account[]; organizations: Organization[]; repositories: Repository[] };

const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "public", label: "Públicos" },
  { value: "private", label: "Privados" },
];

const EMPTY: Filters = { query: "", accountId: null, owner: null, visibility: "all" };

export function Workspace({ accounts, organizations, repositories }: Props) {
  const [selection, setFilters] = useState<Filters>(EMPTY);
  // Conta removida não pode continuar filtrando a lista.
  const filters = accounts.some((a) => a.id === selection.accountId)
    ? selection
    : { ...selection, accountId: null };
  const query = useDeferredValue(filters.query);

  const byId = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const owners = listOwners(repositories, organizations, filters.accountId);
  const visible = filterRepositories(repositories, { ...filters, query });
  const groups = groupByOwner(visible);
  const set = (change: Partial<Filters>) => setFilters({ ...filters, ...change });

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[17rem_1fr]">
      <aside className="grid content-start gap-6 md:sticky md:top-8 md:max-h-[calc(100dvh-4rem)] md:overflow-y-auto">
        <h1 className="text-3xl font-bold tracking-tight">Chaveiro</h1>
        <ul className="grid gap-3">
          {accounts.map((account) => (
            <AccountKey
              key={account.id}
              account={account}
              count={repositories.filter((r) => r.access.some((a) => a.accountId === account.id)).length}
              selected={filters.accountId === account.id}
              onSelect={() => set({ accountId: filters.accountId === account.id ? null : account.id, owner: null })}
            />
          ))}
        </ul>
        <AddAccountDialog />
        {owners.length > 0 && (
          <nav aria-label="Donos dos repositórios">
            <h2 className="mb-2 text-sm font-semibold">Organizações e perfis</h2>
            <ul className="grid gap-0.5">
              {owners.map(({ owner, isOrg, count }) => (
                <li key={owner}>
                  <button
                    type="button"
                    aria-pressed={filters.owner === owner}
                    onClick={() => set({ owner: filters.owner === owner ? null : owner })}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {isOrg ? <Building2 className="size-4 shrink-0" /> : <User className="size-4 shrink-0" />}
                    <span className="min-w-0 flex-1 truncate">{owner}</span>
                    <span className="tabular-nums">{count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </aside>

      <main className="grid min-w-0 content-start gap-5">
        {accounts.length === 0 ? (
          <section className="grid justify-items-start gap-4 rounded-xl bg-card p-8">
            <h2 className="max-w-md text-4xl leading-tight font-bold tracking-tight">
              Pendure sua primeira conta no chaveiro
            </h2>
            <p className="max-w-prose text-muted-foreground">
              Você cola um token do GitHub e aparecem aqui as organizações e os repositórios que aquela conta acessa.
              Repita para cada conta.
            </p>
            <AddAccountDialog label="Adicionar primeira conta" />
          </section>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-56 flex-1">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Buscar repositórios"
                  placeholder="Buscar por nome, descrição ou linguagem"
                  className="h-10 bg-card pl-9"
                  value={filters.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </div>
              <div className="flex gap-1" role="group" aria-label="Visibilidade">
                {VISIBILITY.map(({ value, label }) => (
                  <Button
                    key={value}
                    className="h-10"
                    variant={filters.visibility === value ? "default" : "ghost"}
                    aria-pressed={filters.visibility === value}
                    onClick={() => set({ visibility: value })}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {visible.length} de {repositories.length} repositórios
            </p>
            {groups.map((group) => (
              <section key={group.owner}>
                <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold">
                  {group.isOrg ? <Building2 className="size-5" /> : <User className="size-5" />}
                  {group.owner}
                  <span className="text-sm font-normal text-muted-foreground">{group.repositories.length}</span>
                </h2>
                <ul className="divide-y overflow-hidden rounded-xl bg-card">
                  {group.repositories.map((repository) => (
                    <RepositoryRow key={repository.githubId} repository={repository} accounts={byId} />
                  ))}
                </ul>
              </section>
            ))}
            {visible.length === 0 && (
              <div className="grid justify-items-start gap-3 rounded-xl bg-card p-6">
                <p>Nenhum repositório com esses filtros.</p>
                <Button variant="outline" onClick={() => setFilters(EMPTY)}>
                  Limpar filtros
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
