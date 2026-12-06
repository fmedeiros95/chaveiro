/** Segmentos "." e ".." fariam a URL sair do repositório, então são recusados. */
export function toSegments(path: string): string[] {
  const segments = path.split("/").filter(Boolean);
  if (segments.some((s) => s === "." || s === "..")) throw new Error("Caminho inválido.");
  return segments;
}

export const encodePath = (path: string) => toSegments(path).map(encodeURIComponent).join("/");

export type RepoTab = "commits" | "prs" | "issues" | "actions";

/** Dono e nome do repositório: é o que aparece na URL, como no GitHub. */
export type RepoName = { owner: string; name: string };

/** "dono/nome", como vem das listas do GitHub. */
export function repoFromFullName(fullName: string): RepoName {
  const [owner, name] = fullName.split("/");
  return { owner, name };
}

const repoBase = ({ owner, name }: RepoName) => `/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

/** Nome de cada aba na URL. */
const TAB_SEGMENT: Record<RepoTab, string> = { commits: "commits", prs: "pulls", issues: "issues", actions: "actions" };

/**
 * Forma da URL do repositório:
 *   /:owner/:repo                 files (root)
 *   /:owner/:repo/files/src/a.ts      files (folder or file)
 *   /:owner/:repo/commits              commit list
 *   /:owner/:repo/commits/abc1234      one commit
 *   /:owner/:repo/pulls                pull requests (?state=closed)
 *   /:owner/:repo/pulls/12[/files]     one PR (and its changed files)
 *   /:owner/:repo/issues[/3]           issues, or one issue
 *   /:owner/:repo/actions[/99]         workflow runs, or one run (?log=)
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

/** Interpreta os segmentos depois de /dono/repo. Null quando a URL não existe. */
export function parseRepoSegments(segments: string[]): RepoRoute | null {
  const [head, second, third, fourth] = segments;
  if (head === undefined) return { view: "files", path: "" };
  if (head === "files") return { view: "files", path: segments.slice(1).join("/") };
  if (head === "commits") return second ? { view: "commit", sha: second } : { view: "list", tab: "commits" };
  if (head === "pulls") {
    if (second === undefined) return { view: "list", tab: "prs" };
    const number = positive(second);
    return number && fourth === undefined ? { view: "pull", number, files: third === "files" } : null;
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

type RepoLink = { path?: string; ref?: string; tab?: RepoTab; commit?: string; state?: "closed"; pull?: number; view?: "files"; issue?: number; run?: number; log?: number };

export function repoHref(repo: RepoName, options: RepoLink = {}): string {
  const query = new URLSearchParams();
  if (options.ref) query.set("ref", options.ref);
  if (options.state) query.set("state", "closed");
  if (options.log) query.set("log", String(options.log));

  let route = "";
  if (options.commit) route = `/commits/${encodeURIComponent(options.commit)}`;
  else if (options.pull) route = `/pulls/${options.pull}${options.view === "files" ? "/files" : ""}`;
  else if (options.issue) route = `/issues/${options.issue}`;
  else if (options.run) route = `/actions/${options.run}`;
  else if (options.tab) route = `/${TAB_SEGMENT[options.tab]}`;
  else if (options.path) route = `/files/${encodePath(options.path)}`;

  // Histórico de uma pasta: a aba de commits filtra por caminho, em vez de mudar a URL.
  if (options.path && options.tab === "commits") query.set("path", options.path);

  const text = query.toString();
  return `${repoBase(repo)}${route}${text ? `?${text}` : ""}`;
}

/** Editor em tela cheia, aberto pela tecla "." ou pelo botão da aba Arquivos. */
export function editorHref(repo: RepoName, options: { ref?: string; path?: string } = {}): string {
  const query = new URLSearchParams();
  if (options.ref) query.set("ref", options.ref);
  const text = query.toString();
  const file = options.path ? `/${encodePath(options.path)}` : "";
  return `${repoBase(repo)}/editor${file}${text ? `?${text}` : ""}`;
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
