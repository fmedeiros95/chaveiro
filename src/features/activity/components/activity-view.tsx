"use client";

import { Coffee, FolderGit2, GitCommitHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LoadMore, useReveal } from "@/components/layout/infinite";
import { EmptyState } from "@/components/layout/empty-state";
import { statCardClass, StatContent } from "@/components/layout/stat-card";
import { Segmented } from "@/components/ui/segmented";
import { CopyButton } from "@/features/clone/components/copy-button";
import { Avatar } from "@/features/explorer/components/avatar";
import { repoHref } from "@/features/explorer/lib/paths";
import { formatDate } from "@/lib/format";
import { summarize, type ActivityCommit } from "../lib/summary";

export function ActivityView({ commits }: { commits: ActivityCommit[] }) {
  const [who, setWho] = useState<"mine" | "all">("mine");
  const visible = who === "mine" ? commits.filter((c) => c.mine) : commits;
  const { shown, hasMore, more } = useReveal(visible, 60);
  const days = Map.groupBy(shown, (c) => formatDate(c.date));
  const numbers = [
    { label: "Commits", value: visible.length, icon: <GitCommitHorizontal /> },
    { label: "Repositórios", value: new Set(visible.map((c) => c.repository)).size, icon: <FolderGit2 /> },
    { label: "Pessoas", value: new Set(visible.map((c) => c.author)).size, icon: <Users /> },
  ];

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Autoria"
          options={[
            { value: "mine", label: "Meus" },
            { value: "all", label: "De todos" },
          ]}
          value={who}
          onChange={setWho}
        />
        {visible.length > 0 && <CopyButton text={summarize(visible)} label="Copiar resumo" />}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {numbers.map((n) => (
          <div key={n.label} className={statCardClass(false)}>
            <StatContent icon={n.icon} label={n.label} value={n.value} tone="text-primary" />
          </div>
        ))}
      </div>
      {visible.length === 0 && <EmptyState icon={<Coffee />} title="Nenhum commit no período" hint={who === "mine" ? "Veja “De todos” ou aumente o período." : undefined} />}
      {[...days].map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-1.5 text-sm font-medium">
            {day} <span className="text-xs font-normal text-muted-foreground">{items.length}</span>
          </h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {items.map((c) => (
              <li key={`${c.repository}${c.sha}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                <Avatar login={c.author.includes(" ") ? null : c.author} />
                <Link href={repoHref(c.githubId, { commit: c.sha })} prefetch={false} className="min-w-0 flex-1 truncate hover:text-primary hover:underline">
                  {c.message}
                </Link>
                <span className="max-w-64 truncate rounded-md bg-muted px-2 py-0.5 font-mono text-xs">{c.repository}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMore && <LoadMore onLoad={more} />}
    </div>
  );
}
