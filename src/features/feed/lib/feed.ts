export type FeedKind = "commit" | "pr_opened" | "pr_merged" | "pr_closed" | "issue_opened" | "issue_closed" | "release";

export type FeedItem = {
  key: string;
  kind: FeedKind;
  date: string;
  actor: string;
  title: string;
  repository: string;
  githubId: number;
  number?: number;
  sha?: string;
  url?: string;
  additions?: number;
  deletions?: number;
};

type Actor = { login: string } | null;
export type RawRepo = {
  defaultBranchRef: {
    target: {
      history?: {
        nodes: {
          oid: string;
          messageHeadline: string;
          committedDate: string;
          additions: number;
          deletions: number;
          author: { name: string | null; user: Actor } | null;
          parents: { totalCount: number };
        }[];
      };
    } | null;
  } | null;
  pullRequests: { nodes: { number: number; title: string; createdAt: string; mergedAt: string | null; closedAt: string | null; additions: number; deletions: number; author: Actor; mergedBy: Actor }[] };
  issues: { nodes: { number: number; title: string; createdAt: string; closedAt: string | null; author: Actor }[] };
  releases: { nodes: { name: string | null; tagName: string; publishedAt: string | null; url: string; author: Actor }[] };
};

/** Transforma a resposta de um repositório em eventos a partir de `since`. */
export function toFeedItems(raw: RawRepo, repo: { githubId: number; fullName: string }, since: string): FeedItem[] {
  const items: FeedItem[] = [];
  const add = (kind: FeedKind, id: string | number, date: string | null, rest: Omit<FeedItem, "key" | "kind" | "date" | "repository" | "githubId">) => {
    if (date && date >= since) {
      items.push({ ...rest, key: `${repo.githubId}:${kind}:${id}`, kind, date, repository: repo.fullName, githubId: repo.githubId });
    }
  };
  const who = (actor: Actor) => actor?.login ?? "?";

  for (const c of raw.defaultBranchRef?.target?.history?.nodes ?? []) {
    // Merge commit repete o que o evento "pull request mesclado" já conta.
    if (c.parents.totalCount > 1) continue;
    add("commit", c.oid, c.committedDate, {
      actor: c.author?.user?.login ?? c.author?.name ?? "?",
      title: c.messageHeadline,
      sha: c.oid,
      additions: c.additions,
      deletions: c.deletions,
    });
  }
  for (const p of raw.pullRequests.nodes) {
    const base = { title: p.title, number: p.number, additions: p.additions, deletions: p.deletions };
    add("pr_opened", p.number, p.createdAt, { ...base, actor: who(p.author) });
    if (p.mergedAt) add("pr_merged", p.number, p.mergedAt, { ...base, actor: who(p.mergedBy ?? p.author) });
    else add("pr_closed", p.number, p.closedAt, { ...base, actor: who(p.author) });
  }
  for (const i of raw.issues.nodes) {
    const base = { title: i.title, number: i.number, actor: who(i.author) };
    add("issue_opened", i.number, i.createdAt, base);
    add("issue_closed", i.number, i.closedAt, base);
  }
  for (const r of raw.releases.nodes) {
    add("release", r.tagName, r.publishedAt, { title: r.name || r.tagName, url: r.url, actor: who(r.author) });
  }
  return items;
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
/** Dia no fuso de quem usa, no formato AAAA-MM-DD. */
export const dayKey = (date: string | number) => dayFormat.format(new Date(date));

export type DayTotals = { day: string; commits: number; additions: number; deletions: number; repositories: Record<string, number> };

/** Uma entrada por dia do período, inclusive os dias parados. Linhas vêm dos commits. */
export function dailyTotals(items: FeedItem[], days: number, now: number): DayTotals[] {
  const totals = new Map<string, DayTotals>();
  for (let back = days - 1; back >= 0; back -= 1) {
    const day = dayKey(now - back * 86_400_000);
    totals.set(day, { day, commits: 0, additions: 0, deletions: 0, repositories: {} });
  }
  for (const item of items) {
    const entry = item.kind === "commit" ? totals.get(dayKey(item.date)) : undefined;
    if (!entry) continue;
    entry.commits += 1;
    entry.repositories[item.repository] = (entry.repositories[item.repository] ?? 0) + 1;
    entry.additions += item.additions ?? 0;
    entry.deletions += item.deletions ?? 0;
  }
  return [...totals.values()];
}

export type ContributionDay = { date: string; count: number };

/** Soma os calendários de várias contas, dia a dia. */
export function mergeCalendars(calendars: ContributionDay[][]): ContributionDay[] {
  const total = new Map<string, number>();
  for (const { date, count } of calendars.flat()) total.set(date, (total.get(date) ?? 0) + count);
  return [...total].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
}

export function streaks(days: ContributionDay[]) {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Hoje ainda sem contribuição não quebra a sequência.
  let current = 0;
  for (let i = days.length - (days.at(-1)?.count ? 1 : 2); i >= 0 && days[i].count > 0; i -= 1) current += 1;
  return { current, longest };
}

/** Intensidade de 0 a 4, relativa ao dia mais cheio. */
export const level = (count: number, max: number) => (count === 0 ? 0 : Math.min(4, Math.ceil((count / Math.max(max, 1)) * 4)));

export function ranking(items: FeedItem[], by: "repository" | "actor", limit = 6) {
  const counts = new Map<string, { name: string; githubId: number; count: number }>();
  for (const item of items) {
    const entry = counts.get(item[by]) ?? { name: item[by], githubId: item.githubId, count: 0 };
    entry.count += 1;
    counts.set(item[by], entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
