import "server-only";
import { listAccounts, readToken } from "@/features/accounts/server/account-store";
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

export async function loadInbox(): Promise<Inbox> {
  const accounts = listAccounts();
  const errors = new Set<string>();
  const sections: Inbox["sections"] = [];

  // Em série: a busca do GitHub tem cota curta e não gosta de rajadas.
  for (const { key, title, query } of SECTIONS) {
    const items = new Map<string, Item>();
    let total = 0;
    for (const account of accounts) {
      try {
        const q = encodeURIComponent(`is:open archived:false ${query(account.login)}`);
        const found = await getJson<Found>(readToken(account.id), `/search/issues?q=${q}&sort=updated&per_page=50`);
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
      } catch (error) {
        errors.add(`${account.login}: ${(error as Error).message}`);
      }
    }
    const list = [...items.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    sections.push({ key, title, total: total + list.length, items: list });
  }
  return { sections, errors: [...errors] };
}
