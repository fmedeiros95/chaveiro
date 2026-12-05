import "server-only";
import { listAccounts, readToken } from "@/features/accounts/server/account-store";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import type { Repository } from "@/features/repositories/types";
import { graphql } from "@/server/github/client";
import { mergeCalendars, toFeedItems, type ContributionDay, type FeedItem, type RawRepo } from "../lib/feed";

const MAX_REPOS = 60;
const BATCH = 8;
const CACHE_MS = 5 * 60_000;

export type Feed = { items: FeedItem[]; skipped: number; failed: number; loadedAt: number };
export type Calendar = { login: string; days: ContributionDay[] };

// Montar o feed custa várias consultas: guarda por alguns minutos na memória.
const cache = globalThis as typeof globalThis & { chaveiroCache?: Map<string, { at: number; value: Promise<unknown> }> };

function cached<T>(key: string, work: () => Promise<T>): Promise<T> {
  const store = (cache.chaveiroCache ??= new Map());
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as Promise<T>;
  const value = work();
  store.set(key, { at: Date.now(), value });
  value.catch(() => store.delete(key));
  return value;
}

export const clearFeedCache = () => cache.chaveiroCache?.clear();

const repoQuery = (alias: string, repo: Repository, since: string) =>
  `${alias}: repository(owner: ${JSON.stringify(repo.owner)}, name: ${JSON.stringify(repo.name)}) {
    defaultBranchRef { target { ... on Commit { history(first: 40, since: ${JSON.stringify(since)}) { nodes { oid messageHeadline committedDate additions deletions author { name user { login } } parents { totalCount } } } } } }
    pullRequests(first: 15, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes { number title createdAt mergedAt closedAt additions deletions author { login } mergedBy { login } } }
    issues(first: 10, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes { number title createdAt closedAt author { login } } }
    releases(first: 5, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { name tagName publishedAt url author { login } } }
  }`;

async function buildFeed(days: number): Promise<Feed> {
  const now = Date.now();
  const since = new Date(now - days * 86_400_000).toISOString();
  // Quem não teve push há um mês a mais que o período quase nunca tem novidade.
  const floor = new Date(now - (days + 30) * 86_400_000).toISOString();
  const active = mergeByRepository(listRepositoryRecords()).filter((r) => !r.archived && (r.pushedAt ?? "") >= floor);
  const chosen = active.slice(0, MAX_REPOS);

  const byAccount = Map.groupBy(chosen, (repo) => repo.access[0].accountId);
  const items: FeedItem[] = [];
  let failed = 0;
  for (const [accountId, repositories] of byAccount) {
    for (let start = 0; start < repositories.length; start += BATCH) {
      const batch = repositories.slice(start, start + BATCH);
      try {
        const data = await graphql<Record<string, RawRepo | null>>(
          readToken(accountId),
          `query { ${batch.map((repo, i) => repoQuery(`r${i}`, repo, since)).join("\n")} }`,
        );
        batch.forEach((repo, i) => {
          const raw = data[`r${i}`];
          if (!raw) failed += 1;
          else items.push(...toFeedItems(raw, { githubId: repo.githubId, fullName: `${repo.owner}/${repo.name}` }, since));
        });
      } catch (error) {
        console.error("Feed:", error);
        failed += batch.length;
      }
    }
  }
  items.sort((a, b) => b.date.localeCompare(a.date));
  return { items, failed, skipped: active.length - chosen.length, loadedAt: now };
}

export const loadFeed = (days: number) => cached(`feed:${days}`, () => buildFeed(days));

async function buildCalendars(): Promise<Calendar[]> {
  const results = await Promise.all(
    listAccounts().map(async (account) => {
      type Data = { viewer: { contributionsCollection: { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } } } };
      try {
        const data = await graphql<Data>(
          readToken(account.id),
          "query { viewer { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }",
        );
        const days = data.viewer.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
          w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
        );
        return { login: account.login, days };
      } catch (error) {
        console.error(`Contribuições de ${account.login}:`, error);
        return null;
      }
    }),
  );
  const calendars = results.filter((c): c is Calendar => c !== null);
  return calendars.length > 1 ? [{ login: "Todas", days: mergeCalendars(calendars.map((c) => c.days)) }, ...calendars] : calendars;
}

export const loadCalendars = () => cached("calendars", buildCalendars);
