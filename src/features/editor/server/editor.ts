import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { imageType } from "@/features/explorer/lib/paths";
import { getJson, getText, GitHubError } from "@/server/github/client";
import { memo } from "@/server/memo";
import type { Blob, Snapshot, TreeItem } from "../lib/tree";

type Target = { accountId: number; owner: string; name: string };

const repoPath = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

/** Acima disso o editor fica lento e o GitHub manda o arquivo em pedaços. */
const MAX_BLOB = 5 * 1024 * 1024;

async function readSnapshotNow(target: Target, ref: string): Promise<Snapshot> {
  const token = readToken(target.accountId);
  let commit: string;
  try {
    // Branch, tag ou SHA viram o commit exato: é a base do próximo commit.
    commit = (await getText(token, `${repoPath(target)}/commits/${encodeURIComponent(ref)}`, "application/vnd.github.sha")).trim();
  } catch (error) {
    if (error instanceof GitHubError && (error.status === 404 || error.status === 422)) {
      throw new GitHubError("Essa branch não existe ou o repositório está vazio.", 404);
    }
    throw error;
  }
  type Raw = { truncated: boolean; tree: { path: string; type: TreeItem["type"]; mode: string; sha: string; size?: number }[] };
  const raw = await getJson<Raw>(token, `${repoPath(target)}/git/trees/${commit}?recursive=1`);
  const items = raw.tree.map(({ path, type, mode, sha, size }) => ({ path, type, mode, sha, size: size ?? 0 }));
  return { commit, truncated: raw.truncated, items };
}

async function readBlobNow(target: Target, sha: string, path: string): Promise<Blob> {
  type Raw = { content: string; encoding: string; size: number };
  const raw = await getJson<Raw>(readToken(target.accountId), `${repoPath(target)}/git/blobs/${sha}`);
  if (raw.size > MAX_BLOB) return { kind: "unsupported", reason: "Arquivo grande demais para o editor." };
  const bytes = Buffer.from(raw.content, raw.encoding === "base64" ? "base64" : "utf8");
  const mime = imageType(path);
  if (mime) return { kind: "image", src: `data:${mime};base64,${bytes.toString("base64")}` };
  if (bytes.includes(0)) return { kind: "unsupported", reason: "Arquivo binário." };
  return { kind: "text", text: bytes.toString("utf8") };
}

const keyOf = (name: string, { accountId, owner, name: repo }: Target, ...rest: unknown[]) =>
  JSON.stringify([name, accountId, owner, repo, ...rest]);

export const readSnapshot = (target: Target, ref: string) => memo(keyOf("snapshot", target, ref), () => readSnapshotNow(target, ref));
// Um blob nunca muda: o SHA é o próprio conteúdo.
export const readBlob = (target: Target, sha: string, path: string) =>
  memo(keyOf("blob", target, sha, path), () => readBlobNow(target, sha, path));
