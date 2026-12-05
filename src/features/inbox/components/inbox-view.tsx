"use client";

import { PersonHover } from "@/components/hover/person-hover";
import { TimeAgo } from "@/components/hover/time-ago";
import { CircleDot, ExternalLink, Eye, GitPullRequest, GitPullRequestDraft, Inbox as InboxIcon, PartyPopper, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LoadMore, useReveal } from "@/components/layout/infinite";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { statCardClass, StatContent } from "@/components/layout/stat-card";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/features/explorer/components/avatar";
import type { Inbox, Item } from "../server/inbox";

export type LinkedItem = Item & { href: string | null };
type Section = Omit<Inbox["sections"][number], "items"> & { items: LinkedItem[] };

const ICONS: Record<string, React.ReactNode> = { review: <Eye />, mine: <GitPullRequest />, issues: <CircleDot /> };
const TONES: Record<string, string> = { review: "text-amber-500", mine: "text-emerald-500", issues: "text-primary" };

type Props = { sections: Section[]; errors: string[]; now: number; children?: React.ReactNode };

export function InboxView({ sections, errors, now, children }: Props) {
  // Começa pelo que pede ação de você.
  const [selected, setSelected] = useState((sections.find((s) => s.items.length) ?? sections[0]).key);
  const [query, setQuery] = useState("");
  const section = sections.find((s) => s.key === selected) ?? sections[0];
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const items = section.items.filter((i) => {
    const text = `${i.title} ${i.repository} ${i.author}`.toLowerCase();
    return terms.every((t) => text.includes(t));
  });
  const { shown, hasMore, more } = useReveal(items, 25);
  const total = sections.reduce((sum, s) => sum + s.total, 0);

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<InboxIcon />} title="Pendências" description={`${total} itens abertos esperando por alguém`}>
        {children}
      </PageHeader>
      {errors.map((error) => (
        <p key={error} role="alert" className="rounded-lg border border-destructive/40 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        {sections.map((s) => (
          <button key={s.key} type="button" aria-pressed={s.key === selected} onClick={() => setSelected(s.key)} className={statCardClass(s.key === selected)}>
            <StatContent icon={ICONS[s.key]} label={s.title} value={s.total} tone={TONES[s.key]} />
          </button>
        ))}
      </div>
      <div className="relative">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Filtrar pendências" placeholder="Filtrar por título, repositório ou autor" className="h-9 bg-card pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={<PartyPopper />}
          title={query ? "Nada com esse filtro" : "Nada esperando por aqui"}
          hint={query ? "Tente outro termo." : "Quando algo novo aparecer no GitHub, ele entra nesta lista."}
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {shown.map((item) => {
            const Icon = section.key === "issues" ? CircleDot : item.draft ? GitPullRequestDraft : GitPullRequest;
            const className = "font-medium hover:text-primary hover:underline";
            return (
              <li key={item.url} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50">
                <Icon className={`mt-0.5 size-4 shrink-0 ${item.draft ? "text-muted-foreground" : "text-emerald-500"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm break-words">
                    {item.href ? (
                      <Link href={item.href} prefetch={false} className={className}>
                        {item.title}
                      </Link>
                    ) : (
                      <a href={item.url} target="_blank" rel="noreferrer" className={className}>
                        {item.title}
                      </a>
                    )}
                    {item.draft && <span className="ml-2 rounded border px-1 text-[0.6875rem] text-muted-foreground">rascunho</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono break-all">
                      {item.repository}#{item.number}
                    </span>
                    <PersonHover login={item.author}>
                      <span className="flex items-center gap-1.5">
                        <Avatar login={item.author} className="size-4" /> {item.author}
                      </span>
                    </PersonHover>
                    <span>
                      atualizado <TimeAgo iso={item.updatedAt} now={now} />
                    </span>
                    <span>via {item.accounts.join(" e ")}</span>
                  </p>
                </div>
                <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Abrir ${item.title} no GitHub`} className="text-muted-foreground hover:text-foreground">
                  <ExternalLink className="size-4" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore && <LoadMore onLoad={more} />}
    </main>
  );
}
