"use client";

import { FileCode } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { LoadMore, useRemotePages, type Page } from "@/components/layout/infinite";
import { repoHref, repoFromFullName } from "@/features/explorer/lib/paths";
import { loadMatchesAction } from "../actions";
import type { Match } from "../server/code-search";

export function Matches({ initial, owner, terms }: { initial: Page<Match>; owner: string; terms: string }) {
  const load = useCallback((page: number) => loadMatchesAction(owner, terms, page), [owner, terms]);
  const { items, hasMore, loading, error, more } = useRemotePages(initial, load);

  return (
    <>
      {items.map((match) => (
        <article key={match.url} className="overflow-hidden rounded-xl border bg-card">
          <header className="flex items-center gap-2 px-4 py-2 text-sm">
            <FileCode className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 break-words">
              <span className="text-muted-foreground">{match.repository}/</span>
              {match.githubId ? (
                <Link href={repoHref(repoFromFullName(match.repository), { path: match.path })} prefetch={false} className="font-medium hover:text-primary hover:underline">
                  {match.path}
                </Link>
              ) : (
                <span className="font-medium">{match.path}</span>
              )}
            </span>
            <a href={match.url} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-primary hover:underline">
              GitHub
            </a>
          </header>
          {match.fragments.map((fragment, i) => (
            <pre key={i} className="overflow-x-auto border-t px-4 py-2 font-mono text-xs leading-5">
              {fragment}
            </pre>
          ))}
        </article>
      ))}
      {/* No botão, e não sozinho: o GitHub só deixa buscar 10 vezes por minuto. */}
      {hasMore && <LoadMore onLoad={more} loading={loading} error={error} auto={false} />}
    </>
  );
}
