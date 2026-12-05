import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { getJson, GitHubError } from "@/server/github/client";
import { encodePath, imageType } from "../lib/paths";

type Target = { accountId: number; owner: string; name: string };

export type Entry = { name: string; path: string; type: "dir" | "file" | "symlink" | "submodule"; size: number };
export type Content =
  | { kind: "dir"; entries: Entry[] }
  | { kind: "text"; text: string; size: number }
  | { kind: "image"; src: string; size: number }
  | { kind: "unsupported"; size: number; reason: string };
export type Commit = { sha: string; message: string; author: string; date: string; url: string };

const repoPath = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
const refQuery = (ref?: string) => (ref ? `?ref=${encodeURIComponent(ref)}` : "");

type RawFile = Entry & { content?: string; encoding?: string };

export async function readContent(target: Target, path: string, ref?: string): Promise<Content> {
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

export async function listBranches(target: Target): Promise<string[]> {
  const branches = await getJson<{ name: string }[]>(
    readToken(target.accountId),
    `${repoPath(target)}/branches?per_page=100`,
  );
  return branches.map((b) => b.name);
}

export async function defaultBranch(target: Target): Promise<string> {
  return (await getJson<{ default_branch: string }>(readToken(target.accountId), repoPath(target))).default_branch;
}

export async function listCommits(target: Target, ref: string): Promise<Commit[]> {
  type Raw = {
    sha: string;
    html_url: string;
    author: { login: string } | null;
    commit: { message: string; author: { name: string; date: string } };
  };
  try {
    const commits = await getJson<Raw[]>(
      readToken(target.accountId),
      `${repoPath(target)}/commits?per_page=30&sha=${encodeURIComponent(ref)}`,
    );
    return commits.map((c) => ({
      sha: c.sha,
      url: c.html_url,
      message: c.commit.message.split("\n")[0],
      author: c.author?.login ?? c.commit.author.name,
      date: c.commit.author.date,
    }));
  } catch (error) {
    if (error instanceof GitHubError && error.status === 409) return [];
    throw error;
  }
}
