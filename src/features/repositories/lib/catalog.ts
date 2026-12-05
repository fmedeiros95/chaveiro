import type { Organization, Repository, RepositoryRecord } from "../types";

export type Visibility = "all" | "public" | "private";
export type Scope = "all" | "favorites" | "failing";
export type Filters = {
  scope: Scope;
  query: string;
  accountId: number | null;
  owner: string | null;
  visibility: Visibility;
};
export type Sort = "recent" | "name";
export type OwnerKind = "own" | "org" | "collaboration";
export type Owner = { owner: string; kind: OwnerKind; count: number };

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

export function filterRepositories(
  repositories: Repository[],
  filters: Filters,
  favorites: ReadonlySet<number> = new Set(),
): Repository[] {
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  return repositories.filter((repo) => {
    if (filters.scope === "favorites" && !favorites.has(repo.githubId)) return false;
    if (filters.scope === "failing" && repo.ciState !== "failure") return false;
    if (filters.accountId !== null && !repo.access.some((a) => a.accountId === filters.accountId)) return false;
    if (filters.owner !== null && repo.owner !== filters.owner) return false;
    if (filters.visibility !== "all" && repo.private !== (filters.visibility === "private")) return false;
    const text = `${repo.owner}/${repo.name} ${repo.description ?? ""} ${repo.language ?? ""}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function sortRepositories(repositories: Repository[], sort: Sort): Repository[] {
  if (sort === "recent") return repositories; // mergeByRepository já entrega assim
  return [...repositories].sort((a, b) => `${a.owner}/${a.name}`.localeCompare(`${b.owner}/${b.name}`));
}

/** Donos disponíveis, inclusive organizações sem nenhum repositório visível. */
export function listOwners(
  repositories: Repository[],
  organizations: Organization[],
  accounts: { id: number; login: string }[],
  accountId: number | null,
): Owner[] {
  const own = new Set(accounts.map((a) => a.login));
  const kindOf = (owner: string, isOrg: boolean): OwnerKind => (own.has(owner) ? "own" : isOrg ? "org" : "collaboration");
  const owners = new Map<string, Owner>();

  for (const org of organizations) {
    if (accountId === null || org.accountId === accountId) {
      owners.set(org.login, { owner: org.login, kind: "org", count: 0 });
    }
  }
  for (const repo of repositories) {
    if (accountId !== null && !repo.access.some((a) => a.accountId === accountId)) continue;
    const entry = owners.get(repo.owner) ?? {
      owner: repo.owner,
      kind: kindOf(repo.owner, repo.ownerType === "Organization"),
      count: 0,
    };
    entry.count += 1;
    owners.set(repo.owner, entry);
  }
  return [...owners.values()].sort((a, b) => a.owner.localeCompare(b.owner));
}
