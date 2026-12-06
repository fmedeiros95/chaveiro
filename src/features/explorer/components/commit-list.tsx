"use client";

import { PersonHover } from "@/components/hover/person-hover";
import { TimeAgo } from "@/components/hover/time-ago";
import Link from "next/link";
import { useCallback } from "react";
import { LoadMore, useRemotePages, type Page } from "@/components/layout/infinite";
import { LinkPending } from "@/components/layout/link-pending";
import { CopyButton } from "@/features/clone/components/copy-button";
import { formatDate } from "@/lib/format";
import { loadCommitsAction } from "../actions";
import { repoHref, type RepoName } from "../lib/paths";
import type { Commit } from "../server/explorer";
import { Avatar } from "@/components/ui/avatar";
import { Empty, panel } from "./panel";

type Props = { id: number; repoName: RepoName; branch: string; path: string; initial: Page<Commit>; now: number };

export function CommitList({ id, repoName, branch, path, initial, now }: Props) {
  const load = useCallback((page: number) => loadCommitsAction(id, branch, path, page), [id, branch, path]);
  const { items, hasMore, loading, error, more } = useRemotePages(initial, load);
  const days = Map.groupBy(items, (commit) => formatDate(commit.date));

  return (
    <div className="grid gap-4">
      {path && (
        <p className="text-sm text-muted-foreground">
          Histórico de <code className="font-mono text-foreground">{path}</code>.{" "}
          <Link href={repoHref(repoName, { ref: branch, tab: "commits" })} className="text-primary hover:underline">
            Ver todos os commits
          </Link>
        </p>
      )}
      {items.length === 0 && <Empty>Ainda não há commits.</Empty>}
      {[...days].map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-1.5 text-xs font-medium text-muted-foreground">{day}</h2>
          <ul className={`divide-y ${panel}`}>
            {items.map((commit) => (
              <li key={commit.sha} className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/60">
                <PersonHover login={commit.login}>
                  <span className="shrink-0">
                    <Avatar login={commit.login} name={commit.author} className="size-7" />
                  </span>
                </PersonHover>
                <div className="min-w-0 flex-1">
                  <Link href={repoHref(repoName, { ref: branch, commit: commit.sha })} prefetch={false} className="block truncate font-medium hover:text-primary hover:underline">
                    {commit.message} <span className="inline-block align-middle"><LinkPending /></span>
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {commit.author}, <TimeAgo iso={commit.date} now={now} />
                  </p>
                </div>
                <CopyButton text={commit.sha} label={commit.sha.slice(0, 7)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMore && <LoadMore onLoad={more} loading={loading} error={error} />}
    </div>
  );
}
