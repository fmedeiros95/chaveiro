"use client";

import { ExternalLink } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { useDirectory } from "./directory";

/** Cartão de quem fez a ação. Nomes que não são logins do GitHub ficam sem cartão. */
export function PersonHover({ login, children }: { login: string | null; children: React.ReactElement }) {
  const { logins, repos } = useDirectory();
  if (!login || !/^[\w-]+$/.test(login)) return children;
  const mine = logins.includes(login);
  const owned = Object.values(repos).filter((r) => r.fullName.startsWith(`${login}/`)).length;
  return (
    <HoverCard>
      <HoverCardTrigger render={children} delay={350} />
      <HoverCardContent align="start" className="flex w-72 gap-3 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://github.com/${login}.png?size=96`} alt="" className="size-12 shrink-0 rounded-full bg-muted" />
        <div className="grid min-w-0 content-start gap-1">
          <p className="truncate font-medium">{login}</p>
          <p className="text-xs text-muted-foreground">
            {mine ? "Uma das suas contas" : "Colaborador"}
            {owned > 0 && `, dono de ${owned} repositório(s) da sua lista`}
          </p>
          <a href={`https://github.com/${login}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
            Ver perfil <ExternalLink className="size-3" />
          </a>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
