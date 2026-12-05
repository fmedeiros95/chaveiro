/** Segmentos "." e ".." fariam a URL sair do repositório, então são recusados. */
export function toSegments(path: string): string[] {
  const segments = path.split("/").filter(Boolean);
  if (segments.some((s) => s === "." || s === "..")) throw new Error("Caminho inválido.");
  return segments;
}

export const encodePath = (path: string) => toSegments(path).map(encodeURIComponent).join("/");

export type RepoTab = "commits" | "prs" | "issues" | "actions";

type RepoLink = { path?: string; ref?: string; tab?: RepoTab; commit?: string; state?: "closed"; pull?: number; view?: "arquivos"; issue?: number; run?: number; log?: number };

export function repoHref(id: number, options: RepoLink = {}): string {
  const query = new URLSearchParams();
  if (options.tab) query.set("aba", options.tab);
  if (options.ref) query.set("ref", options.ref);
  if (options.path) query.set("path", options.path);
  if (options.commit) query.set("commit", options.commit);
  if (options.state) query.set("estado", "fechados");
  if (options.pull) query.set("pr", String(options.pull));
  if (options.view) query.set("ver", options.view);
  if (options.issue) query.set("issue", String(options.issue));
  if (options.run) query.set("run", String(options.run));
  if (options.log) query.set("log", String(options.log));
  const text = query.toString();
  return `/repo/${id}${text ? `?${text}` : ""}`;
}

/** Editor em tela cheia, aberto pela tecla "." ou pelo botão da aba Arquivos. */
export function editorHref(id: number, options: { ref?: string; path?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.ref) query.set("ref", options.ref);
  if (options.path) query.set("path", options.path);
  const text = query.toString();
  return `/editor/${id}${text ? `?${text}` : ""}`;
}

const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  ico: "image/x-icon",
};

export const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
export const imageType = (name: string): string | undefined => IMAGE_TYPES[extension(name)];

export const isSha = (value: string) => /^[0-9a-f]{7,40}$/.test(value);

export type DiffLine = { kind: "add" | "del" | "hunk" | "context"; text: string };

export function parsePatch(patch: string): DiffLine[] {
  return patch.split("\n").map((text) => ({
    kind: text.startsWith("@@") ? "hunk" : text.startsWith("+") ? "add" : text.startsWith("-") ? "del" : "context",
    text,
  }));
}
