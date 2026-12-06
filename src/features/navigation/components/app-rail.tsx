"use client";

import { Tip } from "@/components/ui/tip";
import { FolderGit2, GitPullRequest, KeyRound, House, Search, Settings, Activity, Code, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_PALETTE_EVENT } from "./command-palette";

// Primeiro segmento que é uma tela do app; qualquer outro é o dono de um repositório (/dono/repo).
const APP_PATHS = ["repos", "clones", "pending", "search", "activity", "cleanup", "settings"];
const isRepoPath = (p: string) => {
  const [first, second] = p.split("/").slice(1);
  return Boolean(first && second && !APP_PATHS.includes(first));
};

const ITEMS = [
  { href: "/", hint: "Feed e contribuições", label: "Início", Icon: House, active: (p: string) => p === "/" },
  { href: "/repos", hint: "Todos os repositórios", label: "Repos", Icon: KeyRound, active: (p: string) => p === "/repos" || isRepoPath(p) },
  { href: "/clones", hint: "O que está na sua máquina", label: "Clones", Icon: FolderGit2, active: (p: string) => p.startsWith("/clones") },
  { href: "/pending", hint: "Revisões, PRs e issues esperando", label: "Pendências", Icon: GitPullRequest, active: (p: string) => p.startsWith("/pending") },
  { href: "/search", hint: "Buscar dentro do código", label: "Código", Icon: Code, active: (p: string) => p.startsWith("/search") },
  { href: "/activity", hint: "Commits por período", label: "Atividade", Icon: Activity, active: (p: string) => p.startsWith("/activity") },
  { href: "/cleanup", hint: "O que está parado ou esquecido", label: "Faxina", Icon: Sparkles, active: (p: string) => p.startsWith("/cleanup") },
  { href: "/settings", hint: "Sincronização, notificações e tokens", label: "Ajustes", Icon: Settings, active: (p: string) => p.startsWith("/settings") },
];

const item =
  "flex w-16 flex-col items-center gap-1 rounded-md py-2 text-[0.625rem] text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/12 aria-[current=page]:text-primary";

export function AppRail() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex shrink-0 justify-start overflow-auto gap-1 border-t bg-sidebar p-1 md:flex-col md:justify-start md:border-t-0 md:border-r">
      {ITEMS.map(({ href, hint, label, Icon, active }) => (
        <Tip key={href} label={hint} side="right">
          <Link href={href} aria-current={active(pathname) ? "page" : undefined} className={item}>
            <Icon className="size-4" />
            {label}
          </Link>
        </Tip>
      ))}
      <button type="button" className={item} onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}>
        <Search className="size-4" />
        Ctrl K
      </button>
    </nav>
  );
}
