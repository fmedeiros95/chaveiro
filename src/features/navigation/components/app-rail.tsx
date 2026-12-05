"use client";

import { FolderGit2, GitPullRequest, KeyRound, House, Search, Settings, Activity, Code, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_PALETTE_EVENT } from "./command-palette";

const ITEMS = [
  { href: "/", label: "Início", Icon: House, active: (p: string) => p === "/" },
  { href: "/repos", label: "Repos", Icon: KeyRound, active: (p: string) => p.startsWith("/repo") },
  { href: "/clones", label: "Clones", Icon: FolderGit2, active: (p: string) => p.startsWith("/clones") },
  { href: "/pendencias", label: "Pendências", Icon: GitPullRequest, active: (p: string) => p.startsWith("/pendencias") },
  { href: "/busca", label: "Código", Icon: Code, active: (p: string) => p.startsWith("/busca") },
  { href: "/atividade", label: "Atividade", Icon: Activity, active: (p: string) => p.startsWith("/atividade") },
  { href: "/faxina", label: "Faxina", Icon: Sparkles, active: (p: string) => p.startsWith("/faxina") },
  { href: "/ajustes", label: "Ajustes", Icon: Settings, active: (p: string) => p.startsWith("/ajustes") },
];

const item =
  "flex w-16 flex-col items-center gap-1 rounded-md py-2 text-[0.625rem] text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/12 aria-[current=page]:text-primary";

export function AppRail() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex shrink-0 justify-start overflow-auto gap-1 border-t bg-sidebar p-1 md:flex-col md:justify-start md:border-t-0 md:border-r">
      {ITEMS.map(({ href, label, Icon, active }) => (
        <Link key={href} href={href} aria-current={active(pathname) ? "page" : undefined} className={item}>
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
      <button type="button" className={item} onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}>
        <Search className="size-4" />
        Ctrl K
      </button>
    </nav>
  );
}
