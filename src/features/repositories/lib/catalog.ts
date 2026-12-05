import type { Organization, Repository, RepositoryRecord } from "../types";

export type Visibility = "all" | "public" | "private";
export type Filters = {
  query: string;
  accountId: number | null;
  owner: string | null;
  visibility: Visibility;
};
export type OwnerGroup = { owner: string; isOrg: boolean; repositories: Repository[] };

/** Junta o mesmo repositório visto por várias contas. */
export function mergeByRepository(records: RepositoryRecord[]): Repository[] {
  const merged = new Map<number, Repository>();
  for (const { accountId, permission, ...repo } of records) {
    const existing = merged.get(repo.githubId);
    if (existing) existing.access.push({ accountId, permission });
    else merged.set(repo.githubId, { ...repo, access: [{ accountId, permission }] });
  }
  return [...merged.values()].sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""));
}

export function filterRepositories(repositories: Repository[], filters: Filters): Repository[] {
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  return repositories.filter((repo) => {
    if (filters.accountId !== null && !repo.access.some((a) => a.accountId === filters.accountId)) return false;
    if (filters.owner !== null && repo.owner !== filters.owner) return false;
    if (filters.visibility !== "all" && repo.private !== (filters.visibility === "private")) return false;
    const text = `${repo.owner}/${repo.name} ${repo.description ?? ""} ${repo.language ?? ""}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

/** Donos disponíveis, inclusive organizações sem nenhum repositório visível. */
export function listOwners(
  repositories: Repository[],
  organizations: Organization[],
  accountId: number | null,
): { owner: string; isOrg: boolean; count: number }[] {
  const owners = new Map<string, { owner: string; isOrg: boolean; count: number }>();
  for (const org of organizations) {
    if (accountId === null || org.accountId === accountId) {
      owners.set(org.login, { owner: org.login, isOrg: true, count: 0 });
    }
  }
  for (const repo of repositories) {
    if (accountId !== null && !repo.access.some((a) => a.accountId === accountId)) continue;
    const entry = owners.get(repo.owner) ?? { owner: repo.owner, isOrg: repo.ownerType === "Organization", count: 0 };
    entry.count += 1;
    owners.set(repo.owner, entry);
  }
  return [...owners.values()].sort((a, b) => a.owner.localeCompare(b.owner));
}

export function groupByOwner(repositories: Repository[]): OwnerGroup[] {
  const groups = new Map<string, OwnerGroup>();
  for (const repo of repositories) {
    const group = groups.get(repo.owner) ?? {
      owner: repo.owner,
      isOrg: repo.ownerType === "Organization",
      repositories: [],
    };
    group.repositories.push(repo);
    groups.set(repo.owner, group);
  }
  return [...groups.values()].sort((a, b) => a.owner.localeCompare(b.owner));
}
