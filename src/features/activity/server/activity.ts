import "server-only";
import { listAccounts, readToken } from "@/features/accounts/server/account-store";
import { mapLimit } from "@/features/local/server/git";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { getJson } from "@/server/github/client";
import type { ActivityCommit } from "../lib/summary";

const MAX_REPOS = 60;

export async function loadActivity(days: number, now = Date.now()) {
  const since = new Date(now - days * 86_400_000).toISOString();
  const logins = new Set(listAccounts().map((a) => a.login));
  const active = mergeByRepository(listRepositoryRecords()).filter((r) => (r.pushedAt ?? "") >= since);
  let failed = 0;

  // Só a branch padrão, e só repositórios com push no período.
  const results = await mapLimit(active.slice(0, MAX_REPOS), 4, async (repo) => {
    type Raw = { sha: string; author: { login: string } | null; commit: { message: string; author: { name: string; date: string } } };
    try {
      const raw = await getJson<Raw[]>(
        readToken(repo.access[0].accountId),
        `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/commits?since=${since}&per_page=50`,
      );
      return raw.map((c): ActivityCommit => ({
        sha: c.sha,
        message: c.commit.message.split("\n")[0],
        author: c.author?.login ?? c.commit.author.name,
        mine: Boolean(c.author && logins.has(c.author.login)),
        date: c.commit.author.date,
        repository: `${repo.owner}/${repo.name}`,
        githubId: repo.githubId,
      }));
    } catch {
      failed += 1;
      return [];
    }
  });
  return {
    commits: results.flat().sort((a, b) => b.date.localeCompare(a.date)),
    skipped: Math.max(0, active.length - MAX_REPOS),
    failed,
  };
}
