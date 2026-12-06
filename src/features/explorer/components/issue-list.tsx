"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { LoadMore, useRemotePages, type Page } from "@/components/layout/infinite";
import { LinkPending } from "@/components/layout/link-pending";
import { timeAgo } from "@/lib/format";
import { loadIssuesAction } from "../actions";
import { repoHref, type RepoName } from "../lib/paths";
import type { Issue } from "../server/issues";
import { Labels, StateIcon } from "./issue-parts";
import { Empty, panel } from "./panel";

const filter = "flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

export function IssueList({ id, repoName, initial, closed, now }: { id: number; repoName: RepoName; initial: Page<Issue>; closed: boolean; now: number }) {
  const load = useCallback((page: number) => loadIssuesAction(id, closed, page), [id, closed]);
  const { items: issues, hasMore, loading, error, more } = useRemotePages(initial, load);
  return (
    <div className="grid grid-cols-1 gap-3">
      <nav aria-label="Estado" className="flex gap-1">
        <Link href={repoHref(repoName, { tab: "issues" })} aria-current={closed ? undefined : "page"} className={filter}>
          Abertas <LinkPending />
        </Link>
        <Link href={repoHref(repoName, { tab: "issues", state: "closed" })} aria-current={closed ? "page" : undefined} className={filter}>
          Fechadas <LinkPending />
        </Link>
      </nav>
      {issues.length === 0 ? (
        <Empty>Nenhuma issue {closed ? "fechada" : "aberta"}.</Empty>
      ) : (
        <ul className={`divide-y ${panel}`}>
          {issues.map((issue) => (
            <li key={issue.number} className="flex gap-3 px-4 py-2.5 hover:bg-muted/50">
              <span className="mt-0.5">
                <StateIcon state={issue.state} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Link href={repoHref(repoName, { tab: "issues", issue: issue.number })} prefetch={false} className="font-medium break-words hover:text-primary hover:underline">
                    {issue.title} <span className="inline-block align-middle"><LinkPending /></span>
                  </Link>
                  <Labels labels={issue.labels} />
                </p>
                <p className="text-xs text-muted-foreground">
                  #{issue.number} de {issue.author}, atualizada {timeAgo(issue.updatedAt, now)}
                </p>
              </div>
              {issue.comments > 0 && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MessageSquare className="size-3.5" /> {issue.comments}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {hasMore && <LoadMore onLoad={more} loading={loading} error={error} />}
    </div>
  );
}

