import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { getJson, graphql, paginate } from "@/server/github/client";
import { buildTimeline, toChecks, type Check, type RawContext, type TimelineItem } from "../lib/pull";
import type { ChangedFile } from "./explorer";

type Target = { accountId: number; owner: string; name: string };

export type PullDetail = {
  number: number;
  title: string;
  body: string;
  author: string;
  state: "open" | "draft" | "merged" | "closed";
  from: string;
  to: string;
  createdAt: string;
  url: string;
  commits: number;
  changedFiles: number;
  additions: number;
  deletions: number;
  conflicts: boolean;
  headSha: string;
};

const base = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

export async function readPull(target: Target, number: number): Promise<PullDetail> {
  const raw = await getJson<{
    title: string;
    body: string | null;
    user: { login: string } | null;
    state: "open" | "closed";
    draft?: boolean;
    merged: boolean;
    mergeable: boolean | null;
    head: { ref: string; sha: string };
    base: { ref: string };
    created_at: string;
    html_url: string;
    commits: number;
    changed_files: number;
    additions: number;
    deletions: number;
  }>(readToken(target.accountId), `${base(target)}/pulls/${number}`);
  return {
    number,
    title: raw.title,
    body: raw.body ?? "",
    author: raw.user?.login ?? "?",
    state: raw.merged ? "merged" : raw.state === "closed" ? "closed" : raw.draft ? "draft" : "open",
    from: raw.head.ref,
    to: raw.base.ref,
    createdAt: raw.created_at,
    url: raw.html_url,
    commits: raw.commits,
    changedFiles: raw.changed_files,
    additions: raw.additions,
    deletions: raw.deletions,
    conflicts: raw.state === "open" && raw.mergeable === false,
    headSha: raw.head.sha,
  };
}

export async function listPullFiles(target: Target, number: number): Promise<ChangedFile[]> {
  type Raw = Omit<ChangedFile, "previous"> & { previous_filename?: string };
  const { items } = await paginate<Raw>(readToken(target.accountId), `${base(target)}/pulls/${number}/files?per_page=100`);
  return items.map(({ previous_filename, ...file }) => ({ ...file, previous: previous_filename }));
}

/** Comentários gerais, revisões e comentários em linhas, em ordem de data. */
export async function readTimeline(target: Target, number: number): Promise<TimelineItem[]> {
  const token = readToken(target.accountId);
  const all = async <T>(path: string) => (await paginate<T>(token, `${base(target)}${path}?per_page=100`)).items;
  const [comments, reviews, lineComments] = await Promise.all([
    all<Parameters<typeof buildTimeline>[0][number]>(`/issues/${number}/comments`),
    all<Parameters<typeof buildTimeline>[1][number]>(`/pulls/${number}/reviews`),
    all<Parameters<typeof buildTimeline>[2][number]>(`/pulls/${number}/comments`),
  ]);
  return buildTimeline(comments, reviews, lineComments);
}

export async function readChecks(target: Target, number: number): Promise<Check[]> {
  const query = `query { repository(owner: ${JSON.stringify(target.owner)}, name: ${JSON.stringify(target.name)}) { pullRequest(number: ${number}) { commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) { nodes { __typename ... on CheckRun { name status conclusion detailsUrl } ... on StatusContext { context state targetUrl } } } } } } } } } }`;
  const data = await graphql<{
    repository: {
      pullRequest: { commits: { nodes: { commit: { statusCheckRollup: { contexts: { nodes: RawContext[] } } | null } }[] } } | null;
    } | null;
  }>(readToken(target.accountId), query);
  return toChecks(data.repository?.pullRequest?.commits.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? []);
}
