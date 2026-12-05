"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { LoadMore, useReveal } from "@/components/layout/infinite";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { AddAccountDialog } from "@/features/accounts/components/add-account-dialog";
import type { Account } from "@/features/accounts/types";
import { BulkCloneDialog } from "@/features/clone/components/bulk-clone-dialog";
import { filterRepositories, listOwners, sortRepositories, type Scope, type Sort, type Visibility } from "../lib/catalog";
import { EMPTY_VIEW, LIST_URL_KEY, readView, writeView, type ViewState } from "../lib/url-filters";
import type { Organization, Repository } from "../types";
import { RepositoryRow } from "./repository-row";
import { Sidebar } from "./sidebar";

type Props = { accounts: Account[]; organizations: Organization[]; repositories: Repository[]; favorites: number[]; now: number };

const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "public", label: "Públicos" },
  { value: "private", label: "Privados" },
];
const SCOPES: { value: Scope; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "favorites", label: "Favoritos" },
  { value: "failing", label: "CI quebrado" },
];
const SORTS: { value: Sort; label: string }[] = [
  { value: "recent", label: "Recentes" },
  { value: "name", label: "A–Z" },
];

export function Workspace({ accounts, organizations, repositories, favorites, now }: Props) {
  // Os filtros moram na URL: voltar de um repositório não perde nada.
  const stored = readView(useSearchParams());
  // Conta removida não pode continuar filtrando a lista.
  const view = accounts.some((a) => a.id === stored.accountId) ? stored : { ...stored, accountId: null };
  const set = (change: Partial<ViewState>) => window.history.replaceState(null, "", writeView({ ...view, ...change }));

  const listUrl = writeView(view);
  useEffect(() => sessionStorage.setItem(LIST_URL_KEY, listUrl), [listUrl]);

  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea, select, [role=dialog]");
      if (event.key !== "/" || typing) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const byId = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const owners = listOwners(repositories, organizations, accounts, view.accountId);
  const query = useDeferredValue(view.query);
  const favoriteIds = new Set(favorites);
  const visible = sortRepositories(filterRepositories(repositories, { ...view, query }, favoriteIds), view.sort);
  const targets = visible.flatMap((r) => {
    // A conta filtrada, se houver; senão, a primeira que alcança o repositório.
    const account = byId.get(view.accountId ?? r.access[0].accountId);
    if (!account) return [];
    const { sshHost, credentialHelper } = account;
    return [{ owner: r.owner, name: r.name, sshHost, credentialHelper }];
  });

  return (
    <div className="grid h-full grid-rows-[auto_1fr] md:grid-cols-[16rem_1fr] md:grid-rows-1">
      <Sidebar accounts={accounts} repositories={repositories} owners={owners} filters={view} now={now} onChange={set} />
      <main className="flex min-h-0 min-w-0 flex-col">
        {accounts.length === 0 ? (
          <section className="m-auto grid max-w-md justify-items-center gap-3 p-6 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">Adicione sua primeira conta</h2>
            <p className="text-sm text-muted-foreground">
              Cole um token do GitHub para ver as organizações e os repositórios que a conta acessa.
            </p>
            <AddAccountDialog label="Adicionar primeira conta" />
          </section>
        ) : (
          <>
            <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchRef}
                  type="search"
                  aria-label="Buscar repositórios"
                  placeholder="Buscar repositórios (atalho: /)"
                  className="h-8 bg-card pl-8"
                  value={view.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </div>
              <Segmented label="Mostrar" options={SCOPES} value={view.scope} onChange={(scope) => set({ scope })} />
              <Segmented label="Visibilidade" options={VISIBILITY} value={view.visibility} onChange={(visibility) => set({ visibility })} />
              <Segmented label="Ordem" options={SORTS} value={view.sort} onChange={(sort) => set({ sort })} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <div className="mx-auto max-w-6xl">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    {visible.length} de {repositories.length} repositórios{view.owner ? ` em ${view.owner}` : ""}
                  </p>
                  <BulkCloneDialog targets={targets} />
                </div>
                {visible.length > 0 ? (
                  // A chave recomeça do topo quando o filtro muda.
                  <Rows key={listUrl} repositories={visible} accounts={byId} favorites={favoriteIds} now={now} />
                ) : (
                  <div className="grid justify-items-start gap-3 rounded-xl border bg-card p-6">
                    <p className="text-sm">Nenhum repositório com esses filtros.</p>
                    <Button variant="outline" onClick={() => set(EMPTY_VIEW)}>
                      Limpar filtros
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

type RowsProps = { repositories: Repository[]; accounts: Map<number, Account>; favorites: Set<number>; now: number };

function Rows({ repositories, accounts, favorites, now }: RowsProps) {
  const { shown, hasMore, more } = useReveal(repositories);
  return (
    <>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {shown.map((repository) => (
          <RepositoryRow key={repository.githubId} favorite={favorites.has(repository.githubId)} repository={repository} accounts={accounts} now={now} />
        ))}
      </ul>
      {hasMore && <LoadMore onLoad={more} />}
    </>
  );
}
