import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { getJson, GitHubError, send, sendJson } from "@/server/github/client";

export type Who = { githubId: number; accountId: number };

/** Dono e nome saem do banco, e a conta precisa ter acesso ao repositório. */
function resolve({ githubId, accountId }: Who) {
  const record = findRepositoryRecords(githubId).find((r) => r.accountId === accountId);
  if (!record) throw new Error("Essa conta não tem acesso ao repositório.");
  const path = `/repos/${encodeURIComponent(record.owner)}/${encodeURIComponent(record.name)}`;
  return { path, token: readToken(accountId) };
}

export async function addComment(who: Who, number: number, body: string) {
  const { path, token } = resolve(who);
  await send(token, "POST", `${path}/issues/${number}/comments`, { body });
}

export type Verdict = "APPROVE" | "REQUEST_CHANGES";

export async function submitReview(who: Who, number: number, event: Verdict, body: string, headSha: string) {
  const { path, token } = resolve(who);
  // commit_id: a revisão vale para o que você viu, não para o que chegou depois.
  await send(token, "POST", `${path}/pulls/${number}/reviews`, { event, body, commit_id: headSha });
}

export type MergeMethod = "merge" | "squash" | "rebase";

export async function mergePull(who: Who, number: number, method: MergeMethod, headSha: string) {
  const { path, token } = resolve(who);
  // sha: o GitHub recusa o merge se entrou commit novo desde que a tela foi aberta.
  await send(token, "PUT", `${path}/pulls/${number}/merge`, { merge_method: method, sha: headSha });
}

export async function setIssueState(who: Who, number: number, state: "open" | "closed") {
  const { path, token } = resolve(who);
  await send(token, "PATCH", `${path}/issues/${number}`, { state });
}

export async function rerunFailedJobs(who: Who, runId: number) {
  const { path, token } = resolve(who);
  await send(token, "POST", `${path}/actions/runs/${runId}/rerun-failed-jobs`);
}

export type FileChange = { path: string; content: string | null; mode?: "100644" | "100755" };
export type CommitInput = { branch: string; base: string; message: string; changes: FileChange[]; newBranch: boolean };

const refPath = (branch: string) => branch.split("/").map(encodeURIComponent).join("/");

/**
 * Um commit com vários arquivos pela Git Data API. O pai é o commit que o
 * editor abriu: se a branch andou desde então, o GitHub recusa a atualização.
 */
export async function commitFiles(who: Who, { branch, base, message, changes, newBranch }: CommitInput): Promise<string> {
  const { path, token } = resolve(who);
  const parent = await getJson<{ tree: { sha: string } }>(token, `${path}/git/commits/${base}`);
  const tree = await sendJson<{ sha: string }>(token, "POST", `${path}/git/trees`, {
    base_tree: parent.tree.sha,
    // sha null apaga; content cria o blob junto com a árvore.
    tree: changes.map((c) => ({ path: c.path, mode: c.mode ?? "100644", type: "blob", ...(c.content === null ? { sha: null } : { content: c.content }) })),
  });
  const commit = await sendJson<{ sha: string }>(token, "POST", `${path}/git/commits`, { message, tree: tree.sha, parents: [base] });
  if (newBranch) await send(token, "POST", `${path}/git/refs`, { ref: `refs/heads/${branch}`, sha: commit.sha });
  else {
    await send(token, "PATCH", `${path}/git/refs/heads/${refPath(branch)}`, { sha: commit.sha, force: false }).catch((error) => {
      if (error instanceof GitHubError && error.status === 422 && /fast.forward/i.test(error.message)) {
        throw new GitHubError(`A branch ${branch} recebeu commits depois que o editor abriu. Faça o commit numa branch nova ou recarregue (suas mudanças se perdem).`, 409);
      }
      throw error;
    });
  }
  return commit.sha;
}
