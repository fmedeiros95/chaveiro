import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { getJson, paginate } from "@/server/github/client";

type Target = { accountId: number; owner: string; name: string };
export type Issue = {
  number: number;
  title: string;
  author: string;
  state: "open" | "closed";
  body: string;
  createdAt: string;
  updatedAt: string;
  comments: number;
  labels: { name: string; color: string }[];
  url: string;
};

type Raw = {
  number: number;
  title: string;
  user: { login: string } | null;
  state: "open" | "closed";
  body: string | null;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: { name: string; color: string }[];
  html_url: string;
  pull_request?: unknown;
};

const base = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
const toIssue = (r: Raw): Issue => ({
  number: r.number,
  title: r.title,
  author: r.user?.login ?? "?",
  state: r.state,
  body: r.body ?? "",
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  comments: r.comments,
  labels: r.labels.map(({ name, color }) => ({ name, color: /^[0-9a-f]{6}$/i.test(color) ? color : "888888" })),
  url: r.html_url,
});

export async function listIssues(target: Target, state: "open" | "closed"): Promise<Issue[]> {
  const raw = await getJson<Raw[]>(readToken(target.accountId), `${base(target)}/issues?state=${state}&sort=updated&per_page=50`);
  // Esse endpoint do GitHub mistura pull requests com issues.
  return raw.filter((r) => !r.pull_request).map(toIssue);
}

export const readIssue = async (target: Target, number: number) =>
  toIssue(await getJson<Raw>(readToken(target.accountId), `${base(target)}/issues/${number}`));

export async function listComments(target: Target, number: number) {
  const { items } = await paginate<{ id: number; user: { login: string } | null; body: string | null; created_at: string }>(
    readToken(target.accountId),
    `${base(target)}/issues/${number}/comments?per_page=100`,
  );
  return items.map((c) => ({ key: `c${c.id}`, author: c.user?.login ?? "?", date: c.created_at, body: c.body ?? "" }));
}
