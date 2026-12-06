"use client";

import { GitBranch } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { LoadMore, useRemotePages, type Page } from "@/components/layout/infinite";
import { LinkPending } from "@/components/layout/link-pending";
import { timeAgo } from "@/lib/format";
import { loadRunsAction } from "../actions";
import { repoHref, type RepoName } from "../lib/paths";
import type { Run } from "../server/runs";
import { Empty, panel } from "./panel";
import { State } from "./run-state";

export function RunList({ id, repoName, initial, now }: { id: number; repoName: RepoName; initial: Page<Run>; now: number }) {
  const load = useCallback((page: number) => loadRunsAction(id, page), [id]);
  const { items: runs, hasMore, loading, error, more } = useRemotePages(initial, load);
  if (runs.length === 0) return <Empty>Esse repositório não tem execuções do GitHub Actions.</Empty>;
  return (
    <div className="grid grid-cols-1 gap-3">
    <ul className={`divide-y ${panel}`}>
      {runs.map((run) => (
        <li key={run.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50">
          <State state={run.state} />
          <div className="min-w-0 flex-1">
            <Link href={repoHref(repoName, { tab: "actions", run: run.id })} prefetch={false} className="block truncate text-sm font-medium hover:text-primary hover:underline">
              {run.title} <span className="inline-block align-middle"><LinkPending /></span>
            </Link>
            <p className="text-xs text-muted-foreground">
              {run.workflow}, {run.event}, {timeAgo(run.createdAt, now)}
            </p>
          </div>
          <span className="hidden max-w-56 items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 font-mono text-xs sm:flex">
            <GitBranch className="size-3 shrink-0" />
            <span className="truncate">{run.branch}</span>
          </span>
        </li>
      ))}
    </ul>
    {hasMore && <LoadMore onLoad={more} loading={loading} error={error} />}
    </div>
  );
}

