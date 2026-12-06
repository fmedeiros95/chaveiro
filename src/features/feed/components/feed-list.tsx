"use client";

import { PersonHover } from "@/components/hover/person-hover";
import { RepoHover } from "@/components/hover/repo-hover";
import { TimeAgo } from "@/components/hover/time-ago";
import { CircleCheck, CircleDot, GitCommitHorizontal, GitMerge, GitPullRequest, GitPullRequestClosed, Rss, Tag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { LoadMore, useReveal } from "@/components/layout/infinite";
import { Segmented } from "@/components/ui/segmented";
import { CopyButton } from "@/features/clone/components/copy-button";
import { Avatar } from "@/components/ui/avatar";
import { repoHref, repoFromFullName } from "@/features/explorer/lib/paths";
import { summarize } from "@/features/activity/lib/summary";
import { dayKey, ranking, type FeedItem, type FeedKind } from "../lib/feed";

const KINDS: Record<FeedKind, { Icon: typeof Rss; color: string; verb: string }> = {
  commit: { Icon: GitCommitHorizontal, color: "text-muted-foreground", verb: "fez commit" },
  pr_opened: { Icon: GitPullRequest, color: "text-emerald-500", verb: "abriu um pull request" },
  pr_merged: { Icon: GitMerge, color: "text-primary", verb: "mesclou um pull request" },
  pr_closed: { Icon: GitPullRequestClosed, color: "text-destructive", verb: "fechou sem mesclar" },
  issue_opened: { Icon: CircleDot, color: "text-amber-500", verb: "abriu uma issue" },
  issue_closed: { Icon: CircleCheck, color: "text-primary", verb: "issue fechada, aberta por" },
  release: { Icon: Tag, color: "text-emerald-500", verb: "publicou uma versão" },
};

type Type = "all" | "commit" | "pr" | "issue" | "release";
const TYPES: { value: Type; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "commit", label: "Commits" },
  { value: "pr", label: "Pull requests" },
  { value: "issue", label: "Issues" },
  { value: "release", label: "Versões" },
];

const long = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function dayTitle(day: string, now: number) {
  if (day === dayKey(now)) return "Hoje";
  if (day === dayKey(now - 86_400_000)) return "Ontem";
  return long.format(new Date(day));
}

function href(item: FeedItem) {
  if (item.sha) return repoHref(repoFromFullName(item.repository), { commit: item.sha });
  if (item.kind.startsWith("pr_")) return repoHref(repoFromFullName(item.repository), { tab: "prs", pull: item.number });
  if (item.kind.startsWith("issue_")) return repoHref(repoFromFullName(item.repository), { tab: "issues", issue: item.number });
  return null;
}

export function FeedList({ items, logins, now }: { items: FeedItem[]; logins: string[]; now: number }) {
  const [type, setType] = useState<Type>("all");
  const [who, setWho] = useState<"all" | "mine">("all");
  const [repo, setRepo] = useState<string | null>(null);
  const mine = new Set(logins);
  const base = items.filter((i) => who === "all" || mine.has(i.actor));
  const visible = base.filter((i) => (type === "all" || i.kind.startsWith(type)) && (!repo || i.repository === repo));
  const myCommits = base.filter((i) => i.kind === "commit" && mine.has(i.actor)).map((i) => ({ ...i, author: i.actor, mine: true, sha: i.sha!, message: i.title }));

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Tipo" options={TYPES} value={type} onChange={setType} />
          <Segmented
            label="Autoria"
            options={[
              { value: "all", label: "De todos" },
              { value: "mine", label: "Só meu" },
            ]}
            value={who}
            onChange={setWho}
          />
          {repo && (
            <button type="button" onClick={() => setRepo(null)} className="rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs">
              {repo} ✕
            </button>
          )}
          {myCommits.length > 0 && (
            <span className="ml-auto">
              <CopyButton text={summarize(myCommits)} label="Copiar meu resumo" />
            </span>
          )}
        </div>
        {visible.length === 0 ? (
          <EmptyState icon={<Rss />} title="Nada com esses filtros" hint="Aumente o período ou volte para “Tudo”." />
        ) : (
          <Timeline key={`${type}:${who}:${repo}`} items={visible} now={now} />
        )}
      </div>
      <aside className="grid grid-cols-1 gap-3">
        <Ranking title="Repositórios em movimento" entries={ranking(base, "repository")} selected={repo} onSelect={(name) => setRepo(name === repo ? null : name)} />
        <Ranking title="Quem mais fez coisa" entries={ranking(base, "actor")} avatars />
      </aside>
    </div>
  );
}

function Timeline({ items, now }: { items: FeedItem[]; now: number }) {
  const { shown, hasMore, more } = useReveal(items, 30);
  const days = Map.groupBy(shown, (item) => dayKey(item.date));
  return (
    <>
      {[...days].map(([day, entries]) => (
        <section key={day}>
          <h2 className="mb-1.5 text-sm font-medium first-letter:uppercase">{dayTitle(day, now)}</h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {entries.map((item) => (
              <Row key={item.key} item={item} now={now} />
            ))}
          </ul>
        </section>
      ))}
      {hasMore && <LoadMore onLoad={more} />}
    </>
  );
}

function Row({ item, now }: { item: FeedItem; now: number }) {
  const { Icon, color, verb } = KINDS[item.kind];
  const target = href(item);
  const className = "text-sm font-medium break-words hover:text-primary hover:underline";
  return (
    <li className="flex gap-3 px-4 py-3 hover:bg-muted/40">
      <PersonHover login={item.actor}>
      <span className="relative h-fit shrink-0">
        <Avatar login={item.actor} className="size-8" />
        <span className="absolute -right-1 -bottom-1 rounded-full bg-card p-0.5">
          <Icon className={`size-3.5 ${color}`} />
        </span>
      </span>
      </PersonHover>
      <div className="min-w-0 flex-1">
        <p className="text-xs break-words text-muted-foreground">
          {item.kind === "issue_closed" ? (
            <>
              {verb} <span className="font-medium text-foreground">{item.actor}</span>
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">{item.actor}</span> {verb}
            </>
          )}{" "}
          em{" "}
          <RepoHover id={item.githubId}>
            <Link href={repoHref(repoFromFullName(item.repository))} prefetch={false} className="font-mono hover:text-primary hover:underline">
              {item.repository}
            </Link>
          </RepoHover>
        </p>
        {target ? (
          <Link href={target} prefetch={false} className={className}>
            {item.title}
          </Link>
        ) : (
          <a href={item.url} target="_blank" rel="noreferrer" className={className}>
            {item.title}
          </a>
        )}
        <p className="mt-0.5 flex gap-3 text-xs text-muted-foreground tabular-nums">
          <TimeAgo iso={item.date} now={now} />
          {item.number && <span>#{item.number}</span>}
          {item.additions !== undefined && (
            <>
              <span className="text-emerald-500">+{item.additions.toLocaleString("pt-BR")}</span>
              <span className="text-destructive">-{(item.deletions ?? 0).toLocaleString("pt-BR")}</span>
            </>
          )}
        </p>
      </div>
    </li>
  );
}

type RankingProps = {
  title: string;
  entries: ReturnType<typeof ranking>;
  selected?: string | null;
  onSelect?: (name: string) => void;
  avatars?: boolean;
};

function Ranking({ title, entries, selected, onSelect, avatars }: RankingProps) {
  if (entries.length === 0) return null;
  const max = entries[0].count;
  return (
    <section className="rounded-xl border bg-card p-3">
      <h2 className="mb-2 px-1 text-sm font-medium">{title}</h2>
      <ul className="grid gap-1">
        {entries.map((entry) => {
          const content = (
            <>
              <span className="flex items-center gap-2 text-xs">
                {avatars && <Avatar login={entry.name} className="size-4" />}
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                <span className="text-muted-foreground tabular-nums">{entry.count}</span>
              </span>
              <span className="mt-1 block h-1 rounded-full bg-primary" style={{ width: `${(entry.count / max) * 100}%` }} />
            </>
          );
          return (
            <li key={entry.name}>
              {onSelect ? (
                <button type="button" aria-pressed={selected === entry.name} onClick={() => onSelect(entry.name)} className="w-full rounded-md p-1 text-left hover:bg-muted aria-pressed:bg-primary/10">
                  {content}
                </button>
              ) : (
                <div className="p-1">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
