import type { Repository } from "@/features/repositories/types";

const DAY = 86_400_000;

export function classify(repositories: Repository[], now: number) {
  const olderThan = (repo: Repository, days: number) => !repo.pushedAt || now - Date.parse(repo.pushedAt) > days * DAY;
  // Só o que você administra: é onde dá para arquivar ou apagar.
  const mine = repositories.filter((r) => !r.archived && r.access.some((a) => a.permission === "admin"));
  return {
    forks: mine.filter((r) => r.fork && olderThan(r, 180)),
    stale: mine.filter((r) => !r.fork && olderThan(r, 365)),
    archived: repositories.filter((r) => r.archived),
  };
}
