"use client";

import { Tip } from "@/components/ui/tip";
import { ArrowDown, ArrowUp, CircleCheck, Code, Folder, FolderGit2, GitBranch, HardDrive, PencilLine, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { statCardClass, StatContent } from "@/components/layout/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { repoHref, repoFromFullName } from "@/features/explorer/lib/paths";
import type { ActionResult } from "@/lib/action-result";
import { fetchAllAction, fetchCloneAction, openCloneAction, pullCloneAction, saveProjectsDirAction } from "../actions";
import type { LocalClone } from "../server/clones";

type Show = "all" | "behind" | "pending" | "clean";
const isPending = (c: LocalClone) => c.changes > 0 || c.ahead > 0;
const MATCH: Record<Show, (c: LocalClone) => boolean> = {
  all: () => true,
  behind: (c) => c.behind > 0,
  pending: isPending,
  clean: (c) => !c.behind && !isPending(c),
};
const CARDS: { value: Show; label: string; icon: React.ReactNode; tone: string }[] = [
  { value: "all", label: "Na máquina", icon: <HardDrive />, tone: "text-primary" },
  { value: "behind", label: "Atrasados", icon: <ArrowDown />, tone: "text-primary" },
  { value: "pending", label: "Com trabalho local", icon: <PencilLine />, tone: "text-amber-500" },
  { value: "clean", label: "Em dia", icon: <CircleCheck />, tone: "text-emerald-500" },
];

function useAction() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  return { error, pending, run };
}

export function CloneList({ clones, root }: { clones: LocalClone[]; root: string }) {
  const [show, setShow] = useState<Show>("all");
  const [query, setQuery] = useState("");
  const [dir, setDir] = useState(root);
  const folder = useAction();
  const all = useAction();
  const visible = clones.filter(
    (clone) => MATCH[show](clone) && `${clone.folder} ${clone.fullName ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );
  // Agrupa pela primeira pasta, que costuma ser o jeito como a pessoa organiza os projetos.
  const groups = Map.groupBy(visible, (clone) => (clone.folder.includes("/") ? clone.folder.split("/")[0] : "."));

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<FolderGit2 />} title="Meus clones" description="Os repositórios git que estão na sua máquina">
        <Button size="lg" disabled={all.pending || clones.length === 0} onClick={() => all.run(fetchAllAction)}>
          <RefreshCw className={all.pending ? "animate-spin" : ""} />
          {all.pending ? "Verificando…" : "Verificar atualizações"}
        </Button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CARDS.map(({ value, label, icon, tone }) => (
          <button key={value} type="button" aria-pressed={show === value} onClick={() => setShow(value)} className={statCardClass(show === value)}>
            <StatContent icon={icon} label={label} value={clones.filter(MATCH[value]).length} tone={tone} />
          </button>
        ))}
      </div>
      <form
        className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2"
        onSubmit={(e) => {
          e.preventDefault();
          folder.run(() => saveProjectsDirAction(dir));
        }}
      >
        <label htmlFor="projects-dir" className="pl-2 text-sm text-muted-foreground">
          Pasta de projetos
        </label>
        <Input id="projects-dir" className="min-w-56 flex-1 font-mono" value={dir} onChange={(e) => setDir(e.target.value)} />
        <Button type="submit" variant="outline" disabled={folder.pending || dir === root}>
          Salvar pasta
        </Button>
      </form>
      {(folder.error ?? all.error) && (
        <p role="alert" className="text-sm text-destructive">
          {folder.error ?? all.error}
        </p>
      )}
      <div className="relative">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Filtrar clones" placeholder="Filtrar por nome ou pasta" className="h-9 bg-card pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <p className="text-xs text-muted-foreground">“Atrasado” e “em dia” valem desde a última verificação.</p>
      {visible.length === 0 && (
        <EmptyState
          icon={<FolderGit2 />}
          title={clones.length === 0 ? "Nenhum repositório git nessa pasta" : "Nada neste filtro"}
          hint={clones.length === 0 ? "Troque a pasta de projetos ou clone um repositório pela tela dele." : undefined}
        />
      )}
      {[...groups].map(([group, items]) => (
        <section key={group}>
          <h2 className="mb-1.5 flex items-center gap-2 text-sm font-medium">
            <Folder className="size-4 text-muted-foreground" />
            {group === "." ? "Na raiz" : group}
            <span className="text-xs font-normal text-muted-foreground">{items.length}</span>
          </h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {items.map((clone) => (
              <CloneRow key={clone.path} clone={clone} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

function CloneRow({ clone }: { clone: LocalClone }) {
  const { error, pending, run } = useAction();
  const title = clone.fullName ?? clone.folder;
  return (
    <li className="grid gap-1 px-4 py-3 hover:bg-muted/40">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className={`size-2 shrink-0 rounded-full ${clone.error ? "bg-destructive" : isPending(clone) ? "bg-amber-500" : clone.behind ? "bg-primary" : "bg-emerald-500"}`}
        />
        <div className="min-w-0 flex-1 basis-48">
          <p className="truncate text-sm font-medium">
            {clone.githubId ? (
              <Link href={repoHref(repoFromFullName(clone.fullName ?? ""))} prefetch={false} className="hover:text-primary hover:underline">
                {title}
              </Link>
            ) : (
              title
            )}
          </p>
          <p className="truncate font-mono text-xs text-muted-foreground">{clone.folder}</p>
        </div>
        <span className="flex max-w-48 items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 font-mono text-xs">
          <GitBranch className="size-3 shrink-0" />
          <span className="truncate">{clone.branch}</span>
        </span>
        <span className="flex justify-end gap-2 text-xs tabular-nums sm:w-44">
          {clone.changes > 0 && <span className="text-amber-500">{clone.changes} alterado(s)</span>}
          {clone.ahead > 0 && (
            <Tip label="Commits para enviar (push)">
            <span className="flex items-center">
              <ArrowUp className="size-3" />
              {clone.ahead}
            </span>
            </Tip>
          )}
          {clone.behind > 0 && (
            <Tip label="Commits para baixar (pull)">
            <span className="flex items-center text-primary">
              <ArrowDown className="size-3" />
              {clone.behind}
            </span>
            </Tip>
          )}
          {!clone.changes && !clone.ahead && !clone.behind && (
            <span className="text-muted-foreground">{clone.hasUpstream ? "em dia" : "sem upstream"}</span>
          )}
        </span>
        <span className="flex gap-1">
          <Tip label="Busca novidades no GitHub sem mexer nos arquivos (git fetch)">
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => fetchCloneAction(clone.path))}>
              Verificar
            </Button>
          </Tip>
          <Tip label="Baixa os commits novos, só se der para avançar sem merge">
            <Button variant="outline" size="sm" disabled={pending || !clone.hasUpstream} onClick={() => run(() => pullCloneAction(clone.path))}>
            Pull
            </Button>
          </Tip>
          <Tip label="Abrir no VS Code">
            <Button variant="ghost" size="icon-sm" aria-label={`Abrir ${title} no VS Code`} onClick={() => run(() => openCloneAction(clone.path))}>
            <Code />
            </Button>
          </Tip>
        </span>
      </div>
      {(error ?? clone.error) && (
        <p role="alert" className="text-xs break-all text-destructive">
          {error ?? clone.error}
        </p>
      )}
    </li>
  );
}
