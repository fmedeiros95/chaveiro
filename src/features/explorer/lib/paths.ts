/** Segmentos "." e ".." fariam a URL sair do repositório, então são recusados. */
export function toSegments(path: string): string[] {
  const segments = path.split("/").filter(Boolean);
  if (segments.some((s) => s === "." || s === "..")) throw new Error("Caminho inválido.");
  return segments;
}

export const encodePath = (path: string) => toSegments(path).map(encodeURIComponent).join("/");

export type RepoTab = "commits" | "prs" | "issues" | "actions";

/** Nome de cada aba na URL. Em português, como o resto do app. */
const TAB_SEGMENT: Record<RepoTab, string> = { commits: "commits", prs: "pulls", issues: "issues", actions: "actions" };

/**
 * Forma da URL do repositório:
 *   /repos/7                      arquivos (raiz)
 *   /repos/7/arquivos/src/a.ts    arquivos (pasta ou arquivo)
 *   /repos/7/commits              lista de commits
 *   /repos/7/commits/abc1234      um commit
 *   /repos/7/pulls                pull requests (?estado=fechados)
 *   /repos/7/pulls/12[/arquivos]  uma PR (e os arquivos alterados)
 *   /repos/7/issues[/3]           issues, ou uma issue
 *   /repos/7/actions[/99]         execuções, ou uma execução (?log=)
 * Branch fica em ?ref=, porque pode conter barras.
 */
export type RepoRoute =
  | { view: "files"; path: string }
  | { view: "list"; tab: RepoTab }
  | { view: "commit"; sha: string }
  | { view: "pull"; number: number; files: boolean }
  | { view: "issue"; number: number }
  | { view: "run"; id: number };

const positive = (value: string | undefined) => (value && /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : undefined);

/** Interpreta os segmentos depois de /repos/[id]. Null quando a URL não existe. */
export function parseRepoSegments(segments: string[]): RepoRoute | null {
  const [head, second, third, fourth] = segments;
  if (head === undefined) return { view: "files", path: "" };
  if (head === "arquivos") return { view: "files", path: segments.slice(1).join("/") };
  if (head === "commits") return second ? { view: "commit", sha: second } : { view: "list", tab: "commits" };
  if (head === "pulls") {
    if (second === undefined) return { view: "list", tab: "prs" };
    const number = positive(second);
    return number && fourth === undefined ? { view: "pull", number, files: third === "arquivos" } : null;
  }
  if (head === "issues") {
    if (second === undefined) return { view: "list", tab: "issues" };
    const number = positive(second);
    return number && third === undefined ? { view: "issue", number } : null;
  }
  if (head === "actions") {
    if (second === undefined) return { view: "list", tab: "actions" };
    const id = positive(second);
    return id && third === undefined ? { view: "run", id } : null;
  }
  return null;
}

/** Aba que deve aparecer destacada para uma rota. */
export function tabOf(route: RepoRoute | null): RepoTab | undefined {
  if (!route || route.view === "files") return undefined;
  if (route.view === "list") return route.tab;
  if (route.view === "commit") return "commits";
  if (route.view === "pull") return "prs";
  if (route.view === "issue") return "issues";
  return "actions";
}

type RepoLink = { path?: string; ref?: string; tab?: RepoTab; commit?: string; state?: "closed"; pull?: number; view?: "arquivos"; issue?: number; run?: number; log?: number };

export function repoHref(id: number, options: RepoLink = {}): string {
  const query = new URLSearchParams();
  if (options.ref) query.set("ref", options.ref);
  if (options.state) query.set("estado", "fechados");
  if (options.log) query.set("log", String(options.log));

  let route = "";
  if (options.commit) route = `/commits/${encodeURIComponent(options.commit)}`;
  else if (options.pull) route = `/pulls/${options.pull}${options.view === "arquivos" ? "/arquivos" : ""}`;
  else if (options.issue) route = `/issues/${options.issue}`;
  else if (options.run) route = `/actions/${options.run}`;
  else if (options.tab) route = `/${TAB_SEGMENT[options.tab]}`;
  else if (options.path) route = `/arquivos/${encodePath(options.path)}`;

  // Histórico de uma pasta: a aba de commits filtra por caminho, em vez de mudar a URL.
  if (options.path && options.tab === "commits") query.set("path", options.path);

  const text = query.toString();
  return `/repos/${id}${route}${text ? `?${text}` : ""}`;
}

/** Editor em tela cheia, aberto pela tecla "." ou pelo botão da aba Arquivos. */
export function editorHref(id: number, options: { ref?: string; path?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.ref) query.set("ref", options.ref);
  const text = query.toString();
  const file = options.path ? `/${encodePath(options.path)}` : "";
  return `/editor/${id}${file}${text ? `?${text}` : ""}`;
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
