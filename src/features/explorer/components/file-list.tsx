"use client";

import { TimeAgo } from "@/components/hover/time-ago";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { File, Folder, Link2, Package } from "lucide-react";
import Link from "next/link";
import { LinkPending } from "@/components/layout/link-pending";
import { Bone } from "@/components/layout/skeleton";
import { formatDate, formatSize, timeAgo } from "@/lib/format";
import { repoHref, type RepoName } from "../lib/paths";
import type { Entry, LastCommits } from "../server/explorer";
import { Avatar } from "@/components/ui/avatar";
import { Empty, panel } from "./panel";

const ICONS = { dir: Folder, file: File, symlink: Link2, submodule: Package };

type Props = { repoName: RepoName; branch: string; path: string; entries: Entry[]; commits: LastCommits | null; now: number; loading?: boolean };

export function FileList({ repoName, branch, path, entries, commits, now, loading }: Props) {
  if (entries.length === 0) return <Empty>Não há arquivos aqui.</Empty>;
  const parent = path.split("/").slice(0, -1).join("/");
  const latest = commits?.folder;

  return (
    <div className={panel}>
      {loading && (
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5" aria-hidden>
          <Bone className="size-5 rounded-full" />
          <Bone className="h-3.5 w-24" />
          <Bone className="h-3.5 w-64 max-w-[40%]" />
        </div>
      )}
      {latest && (
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2 text-sm">
          <Avatar login={latest.login} name={latest.author} />
          <span className="font-medium">{latest.author}</span>
          <Link href={repoHref(repoName, { ref: branch, commit: latest.sha })} prefetch={false} className="min-w-0 flex-1 truncate text-muted-foreground hover:text-primary hover:underline">
            {latest.message}
          </Link>
          <span className="font-mono text-xs text-muted-foreground">{latest.sha.slice(0, 7)}</span>
          <span className="text-xs text-muted-foreground">{timeAgo(latest.date, now)}</span>
          <Link href={repoHref(repoName, { ref: branch, tab: "commits", path })} prefetch={false} className="text-xs text-primary hover:underline">
            {latest.total} commits
          </Link>
        </div>
      )}
      <ul className="divide-y">
        {path && (
          <li>
            <Link className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted" href={repoHref(repoName, { ref: branch, path: parent })} aria-label="Pasta acima">
              <Folder className="size-4 text-primary" /> ..
            </Link>
          </li>
        )}
        {entries.map((entry) => {
          const Icon = ICONS[entry.type];
          const commit = commits?.byPath.get(entry.path);
          return (
            <li key={entry.path} className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-3 px-4 py-2 text-sm hover:bg-muted/60 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_6rem_4rem]">
              <Link className="flex min-w-0 items-center gap-3 hover:text-primary" href={repoHref(repoName, { ref: branch, path: entry.path })} prefetch={false}>
                <Icon className={`size-4 shrink-0 ${entry.type === "dir" ? "text-primary" : "text-muted-foreground"}`} />
                <span className="truncate">{entry.name}</span>
                <LinkPending />
              </Link>
              <span className="hidden min-w-0 md:block">
                {loading && <Bone className="h-3 w-3/5" />}
                {commit && (
                  <HoverCard>
                    <HoverCardTrigger
                      delay={350}
                      render={<Link href={repoHref(repoName, { ref: branch, commit: commit.sha })} prefetch={false} className="block truncate text-xs text-muted-foreground hover:text-primary hover:underline" />}
                    >
                      {commit.message}
                    </HoverCardTrigger>
                    <HoverCardContent align="start" className="grid w-80 gap-2 p-3">
                      <p className="text-sm font-medium break-words">{commit.message}</p>
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Avatar login={commit.login} name={commit.author} /> {commit.author}, {formatDate(commit.date)}
                      </p>
                      <code className="font-mono text-xs text-muted-foreground">{commit.sha.slice(0, 12)}</code>
                    </HoverCardContent>
                  </HoverCard>
                )}
              </span>
              <span className="hidden text-right text-xs text-muted-foreground md:block">{loading ? <Bone className="ml-auto h-3 w-14" /> : commit && <TimeAgo iso={commit.date} now={now} />}</span>
              <span className="text-right text-xs text-muted-foreground tabular-nums">
                {entry.type === "file" && formatSize(entry.size)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
