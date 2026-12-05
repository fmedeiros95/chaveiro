"use client";

import { ArrowDown, ArrowUp, Code, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { repoHref } from "@/features/explorer/lib/paths";
import type { ActionResult } from "@/lib/action-result";
import { fetchAllAction, fetchCloneAction, openCloneAction, pullCloneAction, saveProjectsDirAction } from "../actions";
import type { LocalClone } from "../server/clones";

type Show = "all" | "behind" | "pending";
const SHOW: { value: Show; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "behind", label: "Atrasados" },
  { value: "pending", label: "Com trabalho local" },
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
  const [dir, setDir] = useState(root);
  const folder = useAction();
  const all = useAction();
  const visible = clones.filter((c) =>
    show === "behind" ? c.behind > 0 : show === "pending" ? c.changes > 0 || c.ahead > 0 : true,
  );

  return (
    <main className="mx-auto grid w-full max-w-5xl content-start gap-4 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Meus clones</h1>
        <Button size="lg" disabled={all.pending || clones.length === 0} onClick={() => all.run(fetchAllAction)}>
          <RefreshCw className={all.pending ? "animate-spin" : ""} />
          {all.pending ? "Verificando…" : "Verificar atualizações"}
        </Button>
      </header>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          folder.run(() => saveProjectsDirAction(dir));
        }}
      >
        <label htmlFor="projects-dir" className="text-sm text-muted-foreground">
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {visible.length} de {clones.length}. “Atrasado” vale desde a última verificação.
        </p>
        <Segmented label="Mostrar" options={SHOW} value={show} onChange={setShow} />
      </div>
      {visible.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-sm">
          {clones.length === 0 ? "Nenhum repositório git nessa pasta." : "Nada neste filtro."}
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {visible.map((clone) => (
            <CloneRow key={clone.path} clone={clone} />
          ))}
        </ul>
      )}
    </main>
  );
}

function CloneRow({ clone }: { clone: LocalClone }) {
  const { error, pending, run } = useAction();
  const title = clone.fullName ?? clone.folder;
  return (
    <li className="grid gap-1 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <p className="truncate text-sm font-medium">
            {clone.githubId ? (
              <Link href={repoHref(clone.githubId)} prefetch={false} className="hover:text-primary hover:underline">
                {title}
              </Link>
            ) : (
              title
            )}
          </p>
          <p className="truncate font-mono text-xs text-muted-foreground">{clone.folder}</p>
        </div>
        <span className="max-w-48 truncate font-mono text-xs text-muted-foreground">{clone.branch}</span>
        <span className="flex w-44 justify-end gap-2 text-xs tabular-nums">
          {clone.changes > 0 && <span className="text-amber-500">{clone.changes} alterado(s)</span>}
          {clone.ahead > 0 && (
            <span title="Commits para enviar" className="flex items-center">
              <ArrowUp className="size-3" />
              {clone.ahead}
            </span>
          )}
          {clone.behind > 0 && (
            <span title="Commits para baixar" className="flex items-center text-primary">
              <ArrowDown className="size-3" />
              {clone.behind}
            </span>
          )}
          {!clone.changes && !clone.ahead && !clone.behind && (
            <span className="text-muted-foreground">{clone.hasUpstream ? "em dia" : "sem upstream"}</span>
          )}
        </span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => fetchCloneAction(clone.path))}>
            Verificar
          </Button>
          <Button variant="outline" size="sm" disabled={pending || !clone.hasUpstream} onClick={() => run(() => pullCloneAction(clone.path))}>
            Pull
          </Button>
          <Button variant="ghost" size="icon-sm" title="Abrir no VS Code" aria-label={`Abrir ${title} no VS Code`} onClick={() => run(() => openCloneAction(clone.path))}>
            <Code />
          </Button>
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
