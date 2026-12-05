import "server-only";
import type { CiState } from "@/features/repositories/types";
import { graphql, type GitHubRepo } from "@/server/github/client";

const BATCH = 40;
const RECENT_MS = 180 * 86_400_000;
type Node = { defaultBranchRef: { target: { statusCheckRollup: { state: string } | null } } | null } | null;

export function toCiState(rollup: string | undefined): CiState | null {
  if (rollup === "SUCCESS") return "success";
  if (rollup === "FAILURE" || rollup === "ERROR") return "failure";
  if (rollup === "PENDING" || rollup === "EXPECTED") return "pending";
  return null;
}

/** Só repositórios com push recente: CI parado há meses é ruído e gasta cota. */
export async function fetchCiStates(token: string, repositories: GitHubRepo[], now = Date.now()) {
  const recent = repositories.filter(
    (r) => !r.archived && r.pushed_at && now - Date.parse(r.pushed_at) < RECENT_MS,
  );
  const states = new Map<number, CiState>();
  for (let start = 0; start < recent.length; start += BATCH) {
    const batch = recent.slice(start, start + BATCH);
    const fields = batch.map(
      (r, i) =>
        `r${i}: repository(owner: ${JSON.stringify(r.owner.login)}, name: ${JSON.stringify(r.name)}) { defaultBranchRef { target { ... on Commit { statusCheckRollup { state } } } } }`,
    );
    const data = await graphql<Record<string, Node>>(token, `query { ${fields.join("\n")} }`);
    batch.forEach((repo, i) => {
      const state = toCiState(data[`r${i}`]?.defaultBranchRef?.target.statusCheckRollup?.state);
      if (state) states.set(repo.id, state);
    });
  }
  return states;
}
