"use client";

import { Lock } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { languageColor } from "@/features/repositories/lib/language-color";
import { timeAgo } from "@/lib/format";
import { useDirectory } from "./directory";

const ROLE = { admin: "administra", write: "escreve", read: "só lê" };
const CI = { success: ["CI passando", "text-emerald-500"], failure: ["CI quebrado", "text-destructive"], pending: ["CI rodando", "text-amber-500"] };

/** Resumo do repositório ao passar o mouse. O filho é o próprio link. */
export function RepoHover({ id, children }: { id: number; children: React.ReactElement }) {
  const { repos, now } = useDirectory();
  const repo = repos[id];
  if (!repo) return children;
  return (
    <HoverCard>
      <HoverCardTrigger render={children} delay={350} />
      <HoverCardContent align="start" className="grid w-80 gap-2 p-3">
        <p className="flex items-center gap-1.5 font-medium break-all">
          {repo.fullName} {repo.private && <Lock className="size-3 shrink-0 text-muted-foreground" />}
        </p>
        <p className="line-clamp-3 text-xs text-muted-foreground">{repo.description ?? "Sem descrição."}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {repo.language && (
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: languageColor(repo.language) }} />
              {repo.language}
            </span>
          )}
          {repo.pushedAt && <span>push {timeAgo(repo.pushedAt, now)}</span>}
          {repo.ciState && <span className={CI[repo.ciState][1]}>{CI[repo.ciState][0]}</span>}
        </p>
        <ul className="grid gap-0.5 border-t pt-2 text-xs">
          {repo.access.map((a) => (
            <li key={a.login} className="flex justify-between gap-2">
              <span>{a.login}</span>
              <span className="text-muted-foreground">{ROLE[a.permission]}</span>
            </li>
          ))}
        </ul>
      </HoverCardContent>
    </HoverCard>
  );
}
