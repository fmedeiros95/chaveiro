import "server-only";
import type { Page } from "@/components/layout/infinite";
import { readToken } from "@/features/accounts/server/account-store";
import { memo } from "@/server/memo";
import { getJson, GitHubError, graphql, paginate } from "@/server/github/client";
import { encodePath, imageType, isSha } from "../lib/paths";

type Target = { accountId: number; owner: string; name: string };

export type Entry = { name: string; path: string; type: "dir" | "file" | "symlink" | "submodule"; size: number };
export type Content =
  | { kind: "dir"; entries: Entry[] }
  | { kind: "text"; text: string; size: number }
  | { kind: "image"; src: string; size: number }
  | { kind: "unsupported"; size: number; reason: string };
export type Commit = { sha: string; message: string; author: string; login: string | null; date: string };
export type ChangedFile = { filename: string; previous?: string; status: string; additions: number; deletions: number; patch?: string };
export type CommitDetail = Commit & {
  body: string;
  verified: boolean;
  parents: string[];
  additions: number;
  deletions: number;
  files: ChangedFile[];
  url: string;
};
export type PullRequest = { number: number; title: string; author: string; url: string; updatedAt: string; draft: boolean; merged: boolean; from: string; to: string };
export type LastCommits = { folder: (Commit & { total: number }) | null; byPath: Map<string, Commit> };
const PER_PAGE = 30;

const repoPath = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
const refQuery = (ref?: string) => (ref ? `?ref=${encodeURIComponent(ref)}` : "");

type RawFile = Entry & { content?: string; encoding?: string };

async function readContentNow(target: Target, path: string, ref?: string): Promise<Content> {
  const encoded = encodePath(path);
  let data: RawFile | RawFile[];
  try {
    data = await getJson(
      readToken(target.accountId),
      `${repoPath(target)}/contents${encoded ? `/${encoded}` : ""}${refQuery(ref)}`,
    );
  } catch (error) {
    // Repositório vazio responde 404 na raiz.
    if (error instanceof GitHubError && error.status === 404 && !encoded) return { kind: "dir", entries: [] };
    if (error instanceof GitHubError && error.status === 404) throw new GitHubError("Esse arquivo ou pasta não existe nesta branch.", 404);
    throw error;
  }
  if (Array.isArray(data)) {
    const entries = data
      .map(({ name, path, type, size }) => ({ name, path, type, size }))
      .sort((a, b) => Number(b.type === "dir") - Number(a.type === "dir") || a.name.localeCompare(b.name));
    return { kind: "dir", entries };
  }
  const { size } = data;
  if (data.encoding !== "base64" || data.content === undefined) {
    return { kind: "unsupported", size, reason: "Arquivo grande demais ou de um tipo que não abre aqui." };
  }
  const bytes = Buffer.from(data.content, "base64");
  const mime = imageType(data.name);
  if (mime) return { kind: "image", size, src: `data:${mime};base64,${bytes.toString("base64")}` };
  if (bytes.includes(0)) return { kind: "unsupported", size, reason: "Arquivo binário." };
  return { kind: "text", size, text: bytes.toString("utf8") };
}

async function listBranchesNow(target: Target): Promise<string[]> {
  const { items } = await paginate<{ name: string }>(readToken(target.accountId), `${repoPath(target)}/branches?per_page=100`);
  return items.map((b) => b.name);
}

async function defaultBranchNow(target: Target): Promise<string> {
  return (await getJson<{ default_branch: string }>(readToken(target.accountId), repoPath(target))).default_branch;
}

type RawCommit = {
  sha: string;
  html_url: string;
  author: { login: string } | null;
  commit: { message: string; author: { name: string; date: string }; verification?: { verified: boolean } };
};

const toCommit = (c: RawCommit): Commit => ({
  sha: c.sha,
  message: c.commit.message.split("\n")[0],
  author: c.author?.login ?? c.commit.author.name,
  login: c.author?.login ?? null,
  date: c.commit.author.date,
});

export async function listCommits(target: Target, ref: string, options: { path?: string; page?: number } = {}): Promise<Page<Commit>> {
  const query = new URLSearchParams({ per_page: String(PER_PAGE), sha: ref, page: String(options.page ?? 1) });
  if (options.path) query.set("path", options.path);
  try {
    const raw = await getJson<RawCommit[]>(readToken(target.accountId), `${repoPath(target)}/commits?${query}`);
    return { items: raw.map(toCommit), hasMore: raw.length === PER_PAGE };
  } catch (error) {
    if (error instanceof GitHubError && error.status === 409) return { items: [], hasMore: false };
    throw error;
  }
}

export async function readCommit(target: Target, sha: string): Promise<CommitDetail> {
  if (!isSha(sha)) throw new GitHubError("Esse commit não existe.", 404);
  const raw = await getJson<
    RawCommit & {
      parents: { sha: string }[];
      stats: { additions: number; deletions: number };
      files?: (Omit<ChangedFile, "previous"> & { previous_filename?: string })[];
    }
  >(readToken(target.accountId), `${repoPath(target)}/commits/${sha}`);
  return {
    ...toCommit(raw),
    body: raw.commit.message.split("\n").slice(1).join("\n").trim(),
    verified: raw.commit.verification?.verified ?? false,
    parents: raw.parents.map((p) => p.sha),
    additions: raw.stats.additions,
    deletions: raw.stats.deletions,
    files: (raw.files ?? []).map(({ previous_filename, ...file }) => ({ ...file, previous: previous_filename })),
    url: raw.html_url,
  };
}

type History = {
  totalCount: number;
  nodes: { oid: string; messageHeadline: string; committedDate: string; author: { name: string; user: { login: string } | null } }[];
};

/** Último commit de cada item da pasta, numa consulta só em vez de uma por arquivo. */
async function lastCommitsNow(target: Target, ref: string, folder: string, paths: string[]): Promise<LastCommits> {
  const token = readToken(target.accountId);
  const fields = "totalCount nodes { oid messageHeadline committedDate author { name user { login } } }";
  const history = (alias: string, path: string) =>
    `${alias}: history(first: 1${path ? `, path: ${JSON.stringify(path)}` : ""}) { ${fields} }`;
  const query = (aliases: string[]) =>
    `query { repository(owner: ${JSON.stringify(target.owner)}, name: ${JSON.stringify(target.name)}) { object(expression: ${JSON.stringify(ref)}) { ... on Commit { ${aliases.join(" ")} } } } }`;
  type Data = { repository: { object: Record<string, History> | null } | null };

  const toLast = (h?: History): Commit | null => {
    const node = h?.nodes[0];
    if (!node) return null;
    const login = node.author.user?.login ?? null;
    return { sha: node.oid, message: node.messageHeadline, date: node.committedDate, author: login ?? node.author.name, login };
  };

  const result: LastCommits = { folder: null, byPath: new Map() };
  const BATCH = 40;
  for (let start = 0; start === 0 || start < paths.length; start += BATCH) {
    const batch = paths.slice(start, start + BATCH);
    const aliases = batch.map((path, i) => history(`p${i}`, path));
    if (start === 0) aliases.push(history("folder", folder));
    const object = (await graphql<Data>(token, query(aliases))).repository?.object;
    if (!object) break;
    const own = toLast(object.folder);
    if (own) result.folder = { ...own, total: object.folder.totalCount };
    batch.forEach((path, i) => {
      const commit = toLast(object[`p${i}`]);
      if (commit) result.byPath.set(path, commit);
    });
  }
  return result;
}

export async function listPulls(target: Target, state: "open" | "closed", page = 1): Promise<Page<PullRequest>> {
  type Raw = {
    number: number;
    title: string;
    user: { login: string } | null;
    html_url: string;
    updated_at: string;
    draft?: boolean;
    merged_at: string | null;
    head: { ref: string };
    base: { ref: string };
  };
  const pulls = await getJson<Raw[]>(
    readToken(target.accountId),
    `${repoPath(target)}/pulls?state=${state}&sort=updated&direction=desc&per_page=${PER_PAGE}&page=${page}`,
  );
  const items: PullRequest[] = pulls.map((p) => ({
    number: p.number,
    title: p.title,
    author: p.user?.login ?? "?",
    url: p.html_url,
    updatedAt: p.updated_at,
    draft: Boolean(p.draft),
    merged: Boolean(p.merged_at),
    from: p.head.ref,
    to: p.base.ref,
  }));
  return { items, hasMore: pulls.length === PER_PAGE };
}

const listLanguagesNow = (target: Target) =>
  getJson<Record<string, number>>(readToken(target.accountId), `${repoPath(target)}/languages`);

// Mesma pasta ou mesma lista pedida em menos de um minuto não volta ao GitHub.
const keyOf = (name: string, { accountId, owner, name: repo }: Target, ...rest: unknown[]) =>
  JSON.stringify([name, accountId, owner, repo, ...rest]);

export const readContent = (target: Target, path: string, ref?: string) =>
  memo(keyOf("content", target, path, ref), () => readContentNow(target, path, ref));
export const listBranches = (target: Target) => memo(keyOf("branches", target), () => listBranchesNow(target));
export const defaultBranch = (target: Target) => memo(keyOf("default", target), () => defaultBranchNow(target));
export const lastCommits = (target: Target, ref: string, folder: string, paths: string[]) =>
  memo(keyOf("last", target, ref, folder, paths), () => lastCommitsNow(target, ref, folder, paths));
export const listLanguages = (target: Target) => memo(keyOf("languages", target), () => listLanguagesNow(target));
