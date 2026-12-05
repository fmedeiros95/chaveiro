import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { send } from "@/server/github/client";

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
