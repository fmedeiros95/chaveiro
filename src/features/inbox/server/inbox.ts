import "server-only";
import { listAccounts, readToken } from "@/features/accounts/server/account-store";
import { mapLimit } from "@/features/local/server/git";
import { refresh, swr } from "@/server/cache";
import { getJson } from "@/server/github/client";

export const SECTIONS = [
  { key: "review", title: "Esperando sua revisão", query: (login: string) => `is:pr review-requested:${login}` },
  { key: "mine", title: "Seus pull requests abertos", query: (login: string) => `is:pr author:${login}` },
  { key: "issues", title: "Issues atribuídas a você", query: (login: string) => `is:issue assignee:${login}` },
] as const;

export type Item = {
  url: string;
  title: string;
  number: number;
  repository: string;
  author: string;
  updatedAt: string;
  draft: boolean;
  accounts: string[];
};
export type Inbox = { sections: { key: string; title: string; total: number; items: Item[] }[]; errors: string[] };

type Found = {
  total_count: number;
  items: {
    html_url: string;
    title: string;
    number: number;
    repository_url: string;
    user: { login: string } | null;
    updated_at: string;
    draft?: boolean;
  }[];
};

async function buildInbox(): Promise<Inbox> {
  const accounts = listAccounts();
  const errors = new Set<string>();
  // Três buscas por vez: rápido sem virar rajada na cota curta da busca.
  const jobs = SECTIONS.flatMap((section) => accounts.map((account) => ({ section, account })));
  const results = await mapLimit(jobs, 3, async ({ section, account }) => {
    try {
      const q = encodeURIComponent(`is:open archived:false ${section.query(account.login)}`);
      const found = await getJson<Found>(readToken(account.id), `/search/issues?q=${q}&sort=updated&per_page=50`);
      return { key: section.key, account, found };
    } catch (error) {
      errors.add(`${account.login}: ${(error as Error).message}`);
      return null;
    }
  });
  if (jobs.length > 0 && results.every((r) => r === null)) throw new Error([...errors][0]);

  const sections = SECTIONS.map(({ key, title }) => {
    const items = new Map<string, Item>();
    let total = 0;
    for (const result of results) {
      if (result?.key !== key) continue;
      const { account, found } = result;
      total += Math.max(0, found.total_count - found.items.length);
      for (const raw of found.items) {
        const existing = items.get(raw.html_url);
        if (existing) existing.accounts.push(account.login);
        else {
          items.set(raw.html_url, {
            url: raw.html_url,
            title: raw.title,
            number: raw.number,
            repository: raw.repository_url.split("/repos/")[1] ?? "",
            author: raw.user?.login ?? "?",
            updatedAt: raw.updated_at,
            draft: Boolean(raw.draft),
            accounts: [account.login],
          });
        }
      }
    }
    const list = [...items.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { key, title, total: total + list.length, items: list };
  });
  return { sections, errors: [...errors] };
}

export const loadInbox = () => swr("inbox", 3 * 60_000, buildInbox);
export const refreshInbox = () => refresh("inbox", buildInbox);
