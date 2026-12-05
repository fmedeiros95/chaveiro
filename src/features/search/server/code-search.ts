import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { getJsonAs } from "@/server/github/client";
import { buildCodeQuery } from "../lib/query";

export type Owner = { login: string; isOrg: boolean; accountId: number };
export type Match = { repository: string; githubId: number | null; path: string; url: string; fragments: string[] };

export function searchableOwners(): Owner[] {
  const owners = new Map<string, Owner>();
  for (const record of listRepositoryRecords()) {
    if (!owners.has(record.owner)) {
      owners.set(record.owner, { login: record.owner, isOrg: record.ownerType === "Organization", accountId: record.accountId });
    }
  }
  return [...owners.values()].sort((a, b) => a.login.localeCompare(b.login));
}

const PER_PAGE = 20;

export async function searchCode(terms: string, owner: Owner, page = 1) {
  const query = encodeURIComponent(buildCodeQuery(terms, owner.login, owner.isOrg));
  const data = await getJsonAs<{
    total_count: number;
    items: { path: string; html_url: string; repository: { id: number; full_name: string }; text_matches?: { fragment: string }[] }[];
  }>(readToken(owner.accountId), `/search/code?q=${query}&per_page=${PER_PAGE}&page=${page}`, "application/vnd.github.text-match+json");
  const known = new Set(listRepositoryRecords().map((r) => r.githubId));
  return {
    total: data.total_count,
    // A busca do GitHub não passa dos 1000 primeiros resultados.
    hasMore: page * PER_PAGE < Math.min(data.total_count, 1000),
    matches: data.items.map((item): Match => ({
      repository: item.repository.full_name,
      githubId: known.has(item.repository.id) ? item.repository.id : null,
      path: item.path,
      url: item.html_url,
      fragments: (item.text_matches ?? []).slice(0, 2).map((m) => m.fragment),
    })),
  };
}
