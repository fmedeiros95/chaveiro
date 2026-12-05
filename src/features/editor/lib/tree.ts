export type TreeItem = { path: string; type: "blob" | "tree" | "commit"; mode: string; sha: string; size: number };
export type Snapshot = { commit: string; truncated: boolean; items: TreeItem[] };
export type Blob = { kind: "text"; text: string } | { kind: "image"; src: string } | { kind: "unsupported"; reason: string };

export type Node = { name: string; path: string; kind: "dir" | "file" | "submodule"; children: Node[] };

const byKindThenName = (a: Node, b: Node) => Number(b.kind === "dir") - Number(a.kind === "dir") || a.name.localeCompare(b.name);

/** Árvore do commit mais os arquivos criados e menos os apagados no editor. */
export function buildTree(items: TreeItem[], added: string[] = [], removed: ReadonlySet<string> = new Set()): Node[] {
  const root: Node = { name: "", path: "", kind: "dir", children: [] };
  const dirs = new Map<string, Node>([["", root]]);

  const dirOf = (path: string): Node => {
    const found = dirs.get(path);
    if (found) return found;
    const cut = path.lastIndexOf("/");
    const node: Node = { name: path.slice(cut + 1), path, kind: "dir", children: [] };
    dirOf(cut < 0 ? "" : path.slice(0, cut)).children.push(node);
    dirs.set(path, node);
    return node;
  };
  const place = (path: string, kind: Node["kind"]) => {
    const cut = path.lastIndexOf("/");
    dirOf(cut < 0 ? "" : path.slice(0, cut)).children.push({ name: path.slice(cut + 1), path, kind, children: [] });
  };

  for (const item of items) {
    if (item.type === "tree") dirOf(item.path);
    else if (!removed.has(item.path)) place(item.path, item.type === "commit" ? "submodule" : "file");
  }
  for (const path of added) place(path, "file");

  const sort = (node: Node) => {
    node.children.sort(byKindThenName);
    node.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

/** Pastas acima de um caminho, da mais externa para a mais interna. */
export function parentsOf(path: string): string[] {
  const parts = path.split("/");
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join("/"));
}

export type Buffer = { original: string | null; value: string };
export type Change = { path: string; kind: "added" | "modified" | "deleted" };

export function listChanges(buffers: Record<string, Buffer>, deleted: ReadonlySet<string>): Change[] {
  const changes: Change[] = [];
  for (const [path, buffer] of Object.entries(buffers)) {
    if (deleted.has(path)) continue;
    if (buffer.original === null) changes.push({ path, kind: "added" });
    else if (buffer.value !== buffer.original) changes.push({ path, kind: "modified" });
  }
  for (const path of deleted) changes.push({ path, kind: "deleted" });
  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

/** Motivo para recusar o caminho de um arquivo novo, ou null se ele serve. */
export function newFileProblem(path: string, items: TreeItem[], added: string[], deleted: ReadonlySet<string>): string | null {
  const parts = path.split("/");
  if (!path.trim()) return "Digite o caminho do arquivo.";
  if (path.startsWith("/") || path.endsWith("/") || parts.some((p) => !p)) return "Caminho com barra sobrando.";
  if (parts.some((p) => p === "." || p === ".." || p === ".git")) return "Caminho inválido.";
  if (/[\\\x00-\x1f]/.test(path)) return "Caminho com caractere inválido.";
  const taken = (p: string) => added.includes(p) || items.some((i) => i.path === p && i.type !== "tree" && !deleted.has(p));
  if (taken(path)) return "Já existe um arquivo com esse nome.";
  if (items.some((i) => i.path === path && i.type === "tree")) return "Já existe uma pasta com esse nome.";
  if (parentsOf(path).some(taken)) return "Uma das pastas do caminho é um arquivo.";
  return null;
}

/** Versão simplificada das regras do `git check-ref-format`. */
export function branchProblem(name: string, existing: string[]): string | null {
  if (!name.trim()) return "Digite o nome da branch.";
  if (/[\s~^:?*[\\\x00-\x1f\x7f]/.test(name) || /\.\.|\/\/|@\{|\.lock(\/|$)|(^|\/)\./.test(name) || /^[/-]|[/.]$/.test(name) || name === "@") {
    return "Nome de branch inválido.";
  }
  if (existing.includes(name)) return "Essa branch já existe.";
  return null;
}
