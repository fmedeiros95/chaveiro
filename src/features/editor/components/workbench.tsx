"use client";

import { ArrowLeft, Columns2, FilePlus, Files, GitBranch, GitCommitHorizontal, LoaderCircle, Search, TriangleAlert, Undo2, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchSelect } from "@/components/ui/search-select";
import { Segmented } from "@/components/ui/segmented";
import { editorHref, repoHref } from "@/features/explorer/lib/paths";
import type { ActingAccount } from "@/features/interact/server/accounts";
import { saveCodeThemeAction } from "@/features/settings/actions";
import { commitAction, readBlobAction } from "../actions";
import { CODE_THEMES, type CodeTheme, toCodeTheme } from "../lib/code-theme";
import { branchProblem, buildTree, listChanges, newFileProblem, parentsOf, type Change, type Snapshot } from "../lib/tree";
import type { Cursor } from "./code-editor";
import { FileTree } from "./file-tree";

// O Monaco pesa alguns MB: só desce quando o editor abre, e nunca no servidor.
const CodeEditor = dynamic(() => import("./code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <Centered>Carregando o editor…</Centered>,
});

type FileState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "image"; src: string }
  | { status: "unsupported"; reason: string }
  | { status: "text"; original: string | null; value: string };
type TextFile = Extract<FileState, { status: "text" }>;

type Props = {
  id: number;
  owner: string;
  name: string;
  gitRef: string;
  isBranch: boolean;
  branches: string[];
  snapshot: Snapshot;
  initialPath: string;
  accounts: ActingAccount[];
  initialTheme: CodeTheme;
};

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid size-full place-items-center p-6 text-center text-sm text-muted-foreground">{children}</div>;
}

/** Letras em ordem, como no "Ir para arquivo" do VS Code. */
function fuzzy(path: string, query: string): boolean {
  let at = 0;
  const lower = path.toLowerCase();
  for (const char of query.toLowerCase()) {
    at = lower.indexOf(char, at) + 1;
    if (!at) return false;
  }
  return true;
}

const without = <T,>(record: Record<string, T>, key: string) => Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

const BADGE = { added: "A", modified: "M", deleted: "D" };
const TONE = { added: "text-emerald-600 dark:text-emerald-400", modified: "text-amber-600 dark:text-amber-400", deleted: "text-destructive" };

export function Workbench({ id, owner, name, gitRef, isBranch, branches, snapshot, initialPath, accounts, initialTheme }: Props) {
  const router = useRouter();
  const items = useMemo(() => new Map(snapshot.items.map((i) => [i.path, i])), [snapshot.items]);
  const firstFile = items.get(initialPath)?.type === "blob" ? initialPath : null;

  const [files, setFiles] = useState<Record<string, FileState>>(() => (firstFile ? { [firstFile]: { status: "loading" } } : {}));
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<string[]>(firstFile ? [firstFile] : []);
  const [active, setActive] = useState<string | null>(firstFile);
  const [diff, setDiff] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(firstFile ? parentsOf(firstFile) : initialPath ? [...parentsOf(initialPath), initialPath] : []),
  );
  const [panel, setPanel] = useState<"files" | "changes">("files");
  // No celular, árvore e código não cabem lado a lado: um aparece por vez. Em telas médias para cima, os dois ficam.
  const [treeOpen, setTreeOpen] = useState(!firstFile);
  const [filter, setFilter] = useState("");
  // A cada clique em "Novo arquivo" o campo recomeça (e volta a ter foco).
  const [creating, setCreating] = useState<{ folder: string; n: number } | null>(null);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [codeTheme, setCodeTheme] = useState(initialTheme);
  const filterInput = useRef<HTMLInputElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);

  const canEdit = accounts.length > 0;
  const textFiles = useMemo(
    () => Object.fromEntries(Object.entries(files).filter((e): e is [string, TextFile] => e[1].status === "text")),
    [files],
  );
  const changes = useMemo(() => listChanges(textFiles, deleted), [textFiles, deleted]);
  const changed = useMemo(() => new Map(changes.map((c) => [c.path, c.kind])), [changes]);
  const added = useMemo(() => changes.filter((c) => c.kind === "added").map((c) => c.path), [changes]);
  const tree = useMemo(() => buildTree(snapshot.items, added, deleted), [snapshot.items, added, deleted]);

  // Só a parte assíncrona: quem chama já marcou o arquivo como "carregando".
  const fetchFile = useCallback(
    (path: string) => {
      const item = items.get(path);
      if (!item || item.type !== "blob") return;
      readBlobAction(id, item.sha, path)
        .then((blob): FileState =>
          blob.kind === "text"
            ? { status: "text", original: blob.text, value: blob.text }
            : blob.kind === "image"
              ? { status: "image", src: blob.src }
              : { status: "unsupported", reason: blob.reason },
        )
        .catch((): FileState => ({ status: "error", message: "Não consegui abrir esse arquivo." }))
        .then((state) => setFiles((current) => (current[path]?.status === "loading" ? { ...current, [path]: state } : current)));
    },
    [id, items],
  );

  useEffect(() => {
    if (firstFile) fetchFile(firstFile);
  }, [firstFile, fetchFile]);

  const openFile = (path: string, options: { diff?: boolean } = {}) => {
    setTreeOpen(false);
    // Arquivo criado aqui não está no commit: já tem o texto, não há o que baixar.
    if (!files[path] && items.get(path)?.type === "blob") {
      setFiles((current) => (current[path] ? current : { ...current, [path]: { status: "loading" } }));
      fetchFile(path);
    }
    setOpen((current) => (current.includes(path) ? current : [...current, path]));
    setActive(path);
    setDiff(Boolean(options.diff));
    setExpanded((current) => new Set([...current, ...parentsOf(path)]));
  };

  const closeTab = (path: string) => {
    const index = open.indexOf(path);
    const rest = open.filter((p) => p !== path);
    setOpen(rest);
    if (active === path) setActive(rest[Math.min(index, rest.length - 1)] ?? null);
  };

  const deleteFile = (path: string) => {
    if (changed.get(path) === "added") {
      setFiles((current) => without(current, path));
    } else {
      setDeleted((current) => new Set([...current, path]));
    }
    closeTab(path);
  };

  const discard = (change: Change) => {
    if (change.kind === "deleted") {
      setDeleted((current) => new Set([...current].filter((p) => p !== change.path)));
    } else if (change.kind === "added") {
      setFiles((current) => without(current, change.path));
      closeTab(change.path);
    } else {
      setFiles((current) => {
        const file = current[change.path] as TextFile;
        return { ...current, [change.path]: { ...file, value: file.original ?? "" } };
      });
    }
  };

  const onChange = useCallback((path: string, value: string) => {
    setFiles((current) => {
      const file = current[path];
      return file?.status === "text" && file.value !== value ? { ...current, [path]: { ...file, value } } : current;
    });
  }, []);

  const createFile = (path: string) => {
    setFiles((current) => ({ ...current, [path]: { status: "text", original: null, value: "" } }));
    setCreating(null);
    openFile(path);
  };

  // Foca já, se o campo está na tela, para não perder a primeira letra digitada.
  const focusFilter = useCallback(() => {
    setPanel("files");
    if (filterInput.current) filterInput.current.select();
    else requestAnimationFrame(() => filterInput.current?.select());
  }, []);
  const focusCommit = useCallback(() => {
    setPanel("changes");
    if (messageInput.current) messageInput.current.focus();
    else requestAnimationFrame(() => messageInput.current?.focus());
  }, []);

  // Fora do editor: Ctrl+P busca arquivo, Ctrl+S leva ao commit.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (event.key === "p") {
        event.preventDefault();
        focusFilter();
      } else if (event.key === "s") {
        event.preventDefault();
        focusCommit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusFilter, focusCommit]);

  // Mudança sem commit só existe nesta aba.
  useEffect(() => {
    if (changes.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes.length]);

  const leave = (href: string) => {
    if (changes.length > 0 && !window.confirm("Suas mudanças sem commit vão se perder. Sair mesmo assim?")) return;
    router.push(href);
  };

  const matches = useMemo(() => {
    const query = filter.trim();
    if (!query) return [];
    const paths = [...snapshot.items.filter((i) => i.type === "blob" && !deleted.has(i.path)).map((i) => i.path), ...added];
    return paths.filter((p) => fuzzy(p, query)).slice(0, 100);
  }, [filter, snapshot.items, deleted, added]);

  const current = active ? files[active] : undefined;
  const activeChange = active ? changed.get(active) : undefined;
  const showDiff = diff && activeChange === "modified" && current?.status === "text";
  const backHref = repoHref({ owner, name }, { ref: gitRef, path: active ?? (initialPath || undefined) });

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b bg-card px-2">
        <button
          type="button"
          onClick={() => setTreeOpen(!treeOpen)}
          aria-expanded={treeOpen}
          aria-label="Mostrar arquivos"
          className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-muted md:hidden"
        >
          <Files className="size-4" />
        </button>
        <button type="button" onClick={() => leave(backHref)} className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm hover:bg-muted" title="Voltar ao repositório">
          <ArrowLeft className="size-4 shrink-0" />
          <span className="min-w-0 truncate text-muted-foreground">{owner}/</span>
          <span className="min-w-0 truncate font-medium">{name}</span>
        </button>
        <SearchSelect
          options={branches.includes(gitRef) ? branches : [gitRef, ...branches]}
          value={gitRef}
          onChange={(next) => next !== gitRef && leave(editorHref({ owner, name }, { ref: next }))}
          label={`Branch atual: ${gitRef}. Trocar de branch`}
          placeholder="Buscar branch…"
          noun="branches"
          icon={<GitBranch className="size-3.5 shrink-0 text-muted-foreground" />}
          mono
        />
        <span className="hidden font-mono text-xs text-muted-foreground sm:inline" title={snapshot.commit}>
          {snapshot.commit.slice(0, 7)}
        </span>
        <span className="flex-1" />
        {activeChange === "modified" && (
          <Button variant={diff ? "secondary" : "ghost"} size="sm" onClick={() => setDiff(!diff)} aria-pressed={diff}>
            <Columns2 /> {diff ? "Voltar ao arquivo" : "Ver mudanças"}
          </Button>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={`${treeOpen ? "flex" : "hidden"} w-full shrink-0 flex-col border-r bg-card md:flex md:w-64 lg:w-72`} aria-label="Barra lateral">
          <div className="flex shrink-0 items-center gap-1 border-b p-1">
            <PanelButton active={panel === "files"} onClick={() => setPanel("files")} icon={<Files />} label="Arquivos" />
            <PanelButton
              active={panel === "changes"}
              onClick={() => setPanel("changes")}
              icon={<GitCommitHorizontal />}
              label="Mudanças"
              count={changes.length}
            />
          </div>
          {panel === "files" ? (
            <>
              <div className="flex shrink-0 items-center gap-1 p-2">
                <label className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-background px-2 focus-within:ring-2 focus-within:ring-ring/40 pointer-coarse:h-8">
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <input
                    ref={filterInput}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && matches[0]) {
                        openFile(matches[0]);
                        setFilter("");
                      } else if (e.key === "Escape") setFilter("");
                    }}
                    placeholder="Ir para arquivo (Ctrl+P)"
                    aria-label="Buscar arquivo pelo nome"
                    className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                  />
                </label>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Novo arquivo"
                    aria-label="Novo arquivo"
                    onClick={() =>
                      setCreating((previous) => ({
                        folder: active && active.includes("/") ? `${active.slice(0, active.lastIndexOf("/"))}/` : "",
                        n: (previous?.n ?? 0) + 1,
                      }))
                    }
                  >
                    <FilePlus />
                  </Button>
                )}
              </div>
              {creating !== null && (
                <NewFile
                  key={creating.n}
                  initial={creating.folder}
                  problem={(path) => newFileProblem(path, snapshot.items, added, deleted)}
                  onCreate={createFile}
                  onCancel={() => setCreating(null)}
                />
              )}
              {snapshot.truncated && (
                <p className="mx-2 mb-2 flex gap-1.5 rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-300">
                  <TriangleAlert className="size-3.5 shrink-0" /> Repositório grande demais: a lista de arquivos está incompleta.
                </p>
              )}
              <div className="min-h-0 flex-1 overflow-auto">
                {filter.trim() ? (
                  <ul className="py-1 text-[13px]" aria-label="Arquivos encontrados">
                    {matches.map((path) => (
                      <li key={path}>
                        <button
                          type="button"
                          onClick={() => {
                            openFile(path);
                            setFilter("");
                          }}
                          className="flex h-6 w-full items-center gap-1.5 px-3 text-left hover:bg-muted pointer-coarse:h-8"
                        >
                          <span className="shrink-0">{path.split("/").at(-1)}</span>
                          <span className="truncate text-xs text-muted-foreground">{path}</span>
                        </button>
                      </li>
                    ))}
                    {matches.length === 0 && <li className="px-3 py-2 text-xs text-muted-foreground">Nenhum arquivo com esse nome.</li>}
                  </ul>
                ) : (
                  <FileTree
                    nodes={tree}
                    expanded={expanded}
                    active={active}
                    changed={changed}
                    canEdit={canEdit}
                    onToggle={(path) =>
                      setExpanded((current) => {
                        const next = new Set(current);
                        if (!next.delete(path)) next.add(path);
                        return next;
                      })
                    }
                    onOpen={openFile}
                    onDelete={deleteFile}
                  />
                )}
              </div>
            </>
          ) : (
            <CommitPanel
              id={id}
              gitRef={gitRef}
              isBranch={isBranch}
              branches={branches}
              base={snapshot.commit}
              accounts={accounts}
              changes={changes}
              files={textFiles}
              modes={items}
              messageInput={messageInput}
              onOpen={(change) => change.kind !== "deleted" && openFile(change.path, { diff: change.kind === "modified" })}
              onDiscard={discard}
              onCommitted={(branch, isNew) => {
                // O que foi para o GitHub vira o novo original.
                setFiles((all) =>
                  Object.fromEntries(Object.entries(all).map(([path, file]) => [path, file.status === "text" ? { ...file, original: file.value } : file])),
                );
                setDeleted(new Set());
                setDiff(false);
                // Árvore nova do GitHub, já com o commit como base do próximo.
                if (isNew) router.push(editorHref({ owner, name }, { ref: branch, path: active ?? undefined }));
                else router.refresh();
              }}
            />
          )}
        </aside>

        <main className={`${treeOpen ? "hidden" : "flex"} min-w-0 flex-1 flex-col md:flex`}>
          {open.length > 0 && (
            <div role="tablist" aria-label="Arquivos abertos" className="flex h-9 shrink-0 overflow-x-auto border-b bg-card">
              {open.map((path) => {
                const kind = changed.get(path);
                return (
                  <div
                    key={path}
                    role="tab"
                    aria-selected={path === active}
                    title={path}
                    onAuxClick={(e) => e.button === 1 && closeTab(path)}
                    className="group/tab flex shrink-0 items-center gap-1 border-r pl-3 pr-1 text-[13px] aria-selected:bg-background aria-selected:shadow-[inset_0_2px_0_var(--primary)]"
                  >
                    <button type="button" onClick={() => openFile(path)} className={`max-w-48 truncate ${kind ? TONE[kind] : "text-muted-foreground group-aria-selected/tab:text-foreground"}`}>
                      {path.split("/").at(-1)}
                    </button>
                    <button
                      type="button"
                      onClick={() => closeTab(path)}
                      aria-label={`Fechar ${path}`}
                      className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-7"
                    >
                      {kind ? <span className="size-2 rounded-full bg-current group-hover/tab:hidden" /> : null}
                      <X className={`size-3.5 ${kind ? "hidden group-hover/tab:block" : ""}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {active && (
            <nav aria-label="Caminho" className="flex h-6 shrink-0 items-center gap-1 px-3 font-mono text-[11px] text-muted-foreground">
              <span className="min-w-0 truncate" title={active}>
                {active.split("/").join(" › ")}
              </span>
              {!canEdit && (
                <span className="ml-auto shrink-0 font-sans">
                  <span className="sm:hidden">Só leitura</span>
                  <span className="hidden sm:inline">Só leitura: nenhuma conta sua escreve aqui</span>
                </span>
              )}
            </nav>
          )}
          <div className="min-h-0 flex-1">
            {!active || !current ? (
              <Centered>
                <span className="grid gap-2">
                  <span className="text-base font-medium text-foreground">
                    {owner}/{name}
                  </span>
                  <span>Escolha um arquivo na lista ou aperte Ctrl+P para buscar pelo nome.</span>
                  <span>As mudanças ficam aqui até você fazer o commit, na aba Mudanças (Ctrl+S).</span>
                </span>
              </Centered>
            ) : current.status === "loading" ? (
              <Centered>
                <LoaderCircle className="size-5 animate-spin text-primary" aria-label="Abrindo arquivo" />
              </Centered>
            ) : current.status === "error" ? (
              <Centered>{current.message}</Centered>
            ) : current.status === "unsupported" ? (
              <Centered>{current.reason}</Centered>
            ) : current.status === "image" ? (
              <div className="grid size-full place-items-center overflow-auto p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={current.src} alt={active} className="max-w-full" />
              </div>
            ) : (
              <CodeEditor
                path={active}
                text={current.value}
                original={showDiff ? (current.original ?? "") : undefined}
                readOnly={!canEdit}
                theme={codeTheme}
                onChange={onChange}
                onCursor={setCursor}
                onSave={focusCommit}
                onQuickOpen={focusFilter}
              />
            )}
          </div>
        </main>
      </div>

      <footer className="flex h-6 shrink-0 items-center gap-3 bg-primary px-3 text-[11px] text-primary-foreground sm:gap-4">
        <span className="flex min-w-0 items-center gap-1">
          <GitBranch className="size-3 shrink-0" />
          <span className="truncate">{gitRef}</span>
        </span>
        <button type="button" onClick={() => setPanel("changes")} className="hover:underline">
          {changes.length === 0 ? "Sem mudanças" : changes.length === 1 ? "1 mudança" : `${changes.length} mudanças`}
        </button>
        <span className="flex-1" />
        {active && current?.status === "text" && cursor && (
          <>
            <span className="hidden sm:inline">
              Ln {cursor.line}, Col {cursor.column}
            </span>
            <span className="hidden sm:inline">{cursor.language}</span>
          </>
        )}
        <Select
          items={CODE_THEMES}
          value={codeTheme}
          onValueChange={(next) => {
            const chosen = toCodeTheme(next);
            setCodeTheme(chosen);
            // Vale também para a aba Arquivos; se falhar, o editor já trocou mesmo assim.
            void saveCodeThemeAction(chosen).then((r) => !r.ok && console.error(r.error));
          }}
        >
          <SelectTrigger aria-label="Tema do código" title="Tema do código" className="h-6 gap-1 px-1 text-[11px] text-primary-foreground hover:bg-primary-foreground/10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CODE_THEMES).map(([value, label]) => (
              <SelectItem key={value} value={value} className="text-xs">
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </footer>
    </div>
  );
}

function PanelButton({ active, onClick, icon, label, count }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground pointer-coarse:h-8 [&_svg]:size-3.5"
    >
      {icon}
      {label}
      {count ? <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{count}</span> : null}
    </button>
  );
}

function NewFile({ initial, problem, onCreate, onCancel }: { initial: string; problem: (path: string) => string | null; onCreate: (path: string) => void; onCancel: () => void }) {
  const [path, setPath] = useState(initial);
  const [touched, setTouched] = useState(false);
  const error = touched ? problem(path) : null;
  return (
    <form
      className="mx-2 mb-2 grid gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!problem(path)) onCreate(path);
      }}
    >
      <input
        autoFocus
        value={path}
        onChange={(e) => setPath(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
        onBlur={() => !path.trim() && onCancel()}
        placeholder="pasta/arquivo.ts"
        aria-label="Caminho do arquivo novo"
        aria-invalid={Boolean(error)}
        className="h-7 rounded-md border bg-background px-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive pointer-coarse:h-8"
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
    </form>
  );
}

type CommitProps = {
  id: number;
  gitRef: string;
  isBranch: boolean;
  branches: string[];
  base: string;
  accounts: ActingAccount[];
  changes: Change[];
  files: Record<string, TextFile>;
  modes: Map<string, { mode: string }>;
  messageInput: React.RefObject<HTMLTextAreaElement | null>;
  onOpen: (change: Change) => void;
  onDiscard: (change: Change) => void;
  onCommitted: (branch: string, isNew: boolean) => void;
};

function CommitPanel({ id, gitRef, isBranch, branches, base, accounts, changes, files, modes, messageInput, onOpen, onDiscard, onCommitted }: CommitProps) {
  const [accountId, setAccountId] = useState(accounts[0]?.id);
  const [target, setTarget] = useState<"current" | "new">(isBranch ? "current" : "new");
  const [newBranch, setNewBranch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const account = accounts.find((a) => a.id === accountId) ?? accounts[0];
  const branchError = target === "new" && newBranch ? branchProblem(newBranch, branches) : null;
  const ready = Boolean(account) && changes.length > 0 && message.trim() && (target === "current" || (newBranch && !branchError));

  const submit = () => {
    if (!ready || !account) return;
    const branch = target === "new" ? newBranch.trim() : gitRef;
    setError(null);
    startTransition(async () => {
      const result = await commitAction({
        githubId: id,
        accountId: account.id,
        branch,
        newBranch: target === "new",
        base,
        message,
        changes: changes.map(({ path, kind }) => {
          const mode = modes.get(path)?.mode;
          return { path, content: kind === "deleted" ? null : files[path].value, mode: mode === "100755" ? "100755" : undefined };
        }),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage("");
      setDone(`Commit ${result.commit.slice(0, 7)} enviado para ${branch}.`);
      onCommitted(branch, target === "new");
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      {accounts.length === 0 ? (
        <p className="m-2 rounded-md bg-muted p-2 text-xs text-muted-foreground">Nenhuma conta sua tem permissão de escrita neste repositório.</p>
      ) : (
        <form
          className="grid gap-2 border-b p-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            ref={messageInput}
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={`Mensagem do commit (Ctrl+Enter envia)`}
            aria-label="Mensagem do commit"
            className="w-full resize-y rounded-md border bg-background p-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          {accounts.length > 1 && (
            <Segmented
              label="Conta que assina o commit"
              options={accounts.map((a) => ({ value: String(a.id), label: a.login }))}
              value={String(account?.id)}
              onChange={(value) => setAccountId(Number(value))}
            />
          )}
          <fieldset className="grid gap-1 text-xs">
            <legend className="sr-only">Onde fazer o commit</legend>
            <label className={`flex items-center gap-1.5 ${isBranch ? "" : "opacity-50"}`}>
              <input type="radio" name="target" checked={target === "current"} disabled={!isBranch} onChange={() => setTarget("current")} />
              Direto em <span className="truncate font-mono">{gitRef}</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="target" checked={target === "new"} onChange={() => setTarget("new")} />
              Numa branch nova
            </label>
            {target === "new" && (
              <>
                <input
                  value={newBranch}
                  onChange={(e) => setNewBranch(e.target.value)}
                  placeholder="minha-branch"
                  aria-label="Nome da branch nova"
                  aria-invalid={Boolean(branchError)}
                  className="h-7 rounded-md border bg-background px-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive pointer-coarse:h-8"
                />
                {branchError && <span className="text-destructive">{branchError}</span>}
              </>
            )}
          </fieldset>
          <Button type="submit" size="sm" disabled={!ready || pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <GitCommitHorizontal />}
            {account ? `Commit como ${account.login}` : "Commit"}
          </Button>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          {done && changes.length === 0 && (
            <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
              {done}
            </p>
          )}
        </form>
      )}
      <h2 className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Mudanças</h2>
      {changes.length === 0 ? (
        <p className="px-3 text-xs text-muted-foreground">Nada mudou ainda. Edite um arquivo e ele aparece aqui.</p>
      ) : (
        <ul className="pb-2 text-[13px]">
          {changes.map((change) => (
            <li key={change.path} className="group/item flex items-center gap-1 pr-1 hover:bg-muted">
              <button
                type="button"
                onClick={() => onOpen(change)}
                disabled={change.kind === "deleted"}
                title={change.path}
                className="flex h-6 min-w-0 flex-1 items-center gap-1.5 pl-3 text-left pointer-coarse:h-8"
              >
                <span className={`truncate ${change.kind === "deleted" ? "line-through" : ""}`}>{change.path.split("/").at(-1)}</span>
                <span className="truncate text-xs text-muted-foreground">{change.path.includes("/") ? change.path.slice(0, change.path.lastIndexOf("/")) : ""}</span>
              </button>
              <button
                type="button"
                onClick={() => onDiscard(change)}
                aria-label={`Descartar mudança em ${change.path}`}
                title="Descartar mudança"
                className="grid size-5 place-items-center rounded text-muted-foreground opacity-0 group-hover/item:opacity-100 hover:bg-background hover:text-foreground focus-visible:opacity-100 pointer-coarse:size-7 pointer-coarse:opacity-100"
              >
                <Undo2 className="size-3" />
              </button>
              <span className={`w-4 text-center text-[11px] font-semibold ${TONE[change.kind]}`}>{BADGE[change.kind]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
