"use client";

import { RepoHover } from "@/components/hover/repo-hover";
import Link from "next/link";
import { LoadMore, useReveal } from "@/components/layout/infinite";
import { repoHref } from "@/features/explorer/lib/paths";
import type { Repository } from "@/features/repositories/types";
import { timeAgo } from "@/lib/format";

export function RepoRows({ repositories, now }: { repositories: Repository[]; now: number }) {
  const { shown, hasMore, more } = useReveal(repositories, 30);
  return (
    <>
      {shown.map((repo) => (
        <li key={repo.githubId} className="flex items-center gap-3 px-4 py-2 text-sm">
          <span className="min-w-0 flex-1 truncate">
            <RepoHover id={repo.githubId}>
              <Link href={repoHref(repo)} prefetch={false} className="hover:text-primary hover:underline">
                {repo.owner}/{repo.name}
              </Link>
            </RepoHover>
          </span>
          <span className="text-xs text-muted-foreground">{repo.pushedAt ? timeAgo(repo.pushedAt, now) : "nunca teve push"}</span>
          <a href={`${repo.htmlUrl}/settings`} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-primary hover:underline">
            Configurar<span className="sr-only sm:not-sr-only"> no GitHub</span>
          </a>
        </li>
      ))}
      {hasMore && (
        <li>
          <LoadMore onLoad={more} />
        </li>
      )}
    </>
  );
}
