"use client";

import { GitMerge, GitPullRequest, GitPullRequestClosed, GitPullRequestDraft } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { LoadMore, useRemotePages, type Page } from "@/components/layout/infinite";
import { LinkPending } from "@/components/layout/link-pending";
import { timeAgo } from "@/lib/format";
import { loadPullsAction } from "../actions";
import { repoHref, type RepoName } from "../lib/paths";
import type { PullRequest } from "../server/explorer";
import { Empty, panel } from "./panel";

type Props = { id: number; repoName: RepoName; branch: string; initial: Page<PullRequest>; closed: boolean; now: number };

export function PullList({ id, repoName, branch, initial, closed, now }: Props) {
  const load = useCallback((page: number) => loadPullsAction(id, closed, page), [id, closed]);
  const { items: pulls, hasMore, loading, error, more } = useRemotePages(initial, load);
  const filter = "inline-flex h-8 items-center rounded-md px-3 text-xs font-medium text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground";
  return (
    <div className="grid gap-3">
      <nav aria-label="Estado" className="flex gap-1">
        <Link href={repoHref(repoName, { ref: branch, tab: "prs" })} aria-current={closed ? undefined : "page"} className={filter}>
          Abertos <LinkPending />
        </Link>
        <Link href={repoHref(repoName, { ref: branch, tab: "prs", state: "closed" })} aria-current={closed ? "page" : undefined} className={filter}>
          Fechados <LinkPending />
        </Link>
      </nav>
      {pulls.length === 0 ? (
        <Empty>Nenhum pull request {closed ? "fechado" : "aberto"}.</Empty>
      ) : (
        <ul className={`divide-y ${panel}`}>
          {pulls.map((pull) => {
            const [Icon, color, label] = pull.merged
              ? [GitMerge, "text-primary", "mesclado"]
              : closed
                ? [GitPullRequestClosed, "text-destructive", "fechado"]
                : pull.draft
                  ? [GitPullRequestDraft, "text-muted-foreground", "rascunho"]
                  : [GitPullRequest, "text-emerald-500", "aberto"];
            return (
              <li key={pull.number} className="flex gap-3 px-4 py-2.5">
                <Icon className={`mt-0.5 size-4 shrink-0 ${color}`} aria-label={label} />
                <div className="min-w-0">
                  <Link href={repoHref(repoName, { tab: "prs", pull: pull.number })} prefetch={false} className="text-sm font-medium break-words hover:text-primary hover:underline">
                    {pull.title} <span className="inline-block align-middle"><LinkPending /></span>
                  </Link>
                  <p className="text-xs break-words text-muted-foreground">
                    #{pull.number} de {pull.author}, {pull.from} → {pull.to}, atualizado {timeAgo(pull.updatedAt, now)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore && <LoadMore onLoad={more} loading={loading} error={error} />}
    </div>
  );
}
