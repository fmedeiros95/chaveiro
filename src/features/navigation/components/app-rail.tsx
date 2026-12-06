"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Tip } from "@/components/ui/tip";
import { FolderGit2, GitPullRequest, KeyRound, House, Search, Settings, Activity, Code, Menu, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { OPEN_PALETTE_EVENT } from "./command-palette";

// Primeiro segmento que é uma tela do app; qualquer outro é o dono de um repositório (/dono/repo).
const APP_PATHS = ["repos", "clones", "pending", "search", "activity", "cleanup", "settings"];
const isRepoPath = (p: string) => {
  const [first, second] = p.split("/").slice(1);
  return Boolean(first && second && !APP_PATHS.includes(first));
};

type Group = "Principal" | "Ferramentas" | "Conta";
type Item = {
  href: string;
  hint: string;
  label: string;
  Icon: typeof House;
  active: (p: string) => boolean;
  group: Group;
  // No celular, aparece direto na barra de baixo. Os demais ficam no Menu.
  primary?: boolean;
};

const ITEMS: Item[] = [
  { href: "/", hint: "Feed e contribuições", label: "Início", Icon: House, active: (p) => p === "/", group: "Principal", primary: true },
  { href: "/repos", hint: "Todos os repositórios", label: "Repos", Icon: KeyRound, active: (p) => p === "/repos" || isRepoPath(p), group: "Principal", primary: true },
  { href: "/pending", hint: "Revisões, PRs e issues", label: "Pendências", Icon: GitPullRequest, active: (p) => p.startsWith("/pending"), group: "Principal", primary: true },
  { href: "/clones", hint: "O que está na sua máquina", label: "Clones", Icon: FolderGit2, active: (p) => p.startsWith("/clones"), group: "Principal", primary: true },
  { href: "/search", hint: "Buscar no código", label: "Código", Icon: Code, active: (p) => p.startsWith("/search"), group: "Ferramentas" },
  { href: "/activity", hint: "Commits por período", label: "Atividade", Icon: Activity, active: (p) => p.startsWith("/activity"), group: "Ferramentas" },
  { href: "/cleanup", hint: "Parado ou esquecido", label: "Faxina", Icon: Sparkles, active: (p) => p.startsWith("/cleanup"), group: "Ferramentas" },
  { href: "/settings", hint: "Sync, avisos e tokens", label: "Ajustes", Icon: Settings, active: (p) => p.startsWith("/settings"), group: "Conta" },
];

const GROUPS: Group[] = ["Principal", "Ferramentas", "Conta"];

// Barra do celular: divide a largura igualmente, só ícones. Os nomes ficam para leitores de tela.
const item =
  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-md py-2 text-[0.625rem] text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/12 aria-[current=page]:text-primary md:w-16 md:flex-none md:gap-1";

// Folha que sobe de baixo, no celular.
const sheet =
  "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border-t bg-popover pb-[env(safe-area-inset-bottom)] text-popover-foreground outline-none duration-300 data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom";

// Cada tela vira um cartão com ícone em cima e nome embaixo, como nos prints.
const tile =
  "flex flex-col items-start gap-3 rounded-xl border bg-card p-3 text-left text-sm font-medium hover:bg-muted aria-[current=page]:border-primary/50 aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary";

export function AppRail() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));

  return (
    <>
      <nav aria-label="Principal" className="flex shrink-0 gap-0.5 border-t bg-sidebar p-1 md:flex-col md:justify-start md:gap-1 md:overflow-auto md:border-t-0 md:border-r">
        {ITEMS.map(({ href, hint, label, Icon, active, primary }) => (
          <Tip key={href} label={hint} side="right">
            <Link
              href={href}
              aria-current={active(pathname) ? "page" : undefined}
              className={primary ? item : `${item} hidden md:flex`}
            >
              <Icon className="size-4" />
              <span>{label}</span>
            </Link>
          </Tip>
        ))}
        <button type="button" className={`${item} md:hidden`} onClick={() => setMenuOpen(true)}>
          <Menu className="size-4" />
          <span>Menu</span>
        </button>
        <button type="button" className={`${item} hidden md:flex`} onClick={openPalette}>
          <Search className="size-4" />
          <span className="sr-only md:not-sr-only">Ctrl K</span>
        </button>
      </nav>

      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/30 duration-300 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <DialogPrimitive.Popup className={sheet}>
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
            <DialogPrimitive.Title className="px-4 pt-4 pb-2 text-lg font-semibold tracking-tight">Menu</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Todas as telas do Chaveiro</DialogPrimitive.Description>

            <div className="overflow-y-auto px-4 pb-6">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openPalette();
                }}
                className="mb-4 flex w-full items-center gap-3 rounded-xl border bg-card px-3 py-3 text-left text-sm hover:bg-muted"
              >
                <Search className="size-4 text-muted-foreground" /> Buscar repositório
                <span className="ml-auto text-xs text-muted-foreground">Ctrl K</span>
              </button>

              {GROUPS.map((group) => (
                <section key={group} className="mb-5">
                  <h2 className="mb-2 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{group}</h2>
                  <ul className="grid grid-cols-3 gap-2">
                    {ITEMS.filter((i) => i.group === group).map(({ href, label, hint, Icon, active }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={active(pathname) ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className={tile}
                        >
                          <Icon className="size-5" />
                          <span className="flex flex-col gap-0.5">
                            <span>{label}</span>
                            <span className="text-[0.6875rem] leading-tight font-normal text-muted-foreground">{hint}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
