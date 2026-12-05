import type { Metadata } from "next";
import { DirectoryProvider } from "@/components/hover/directory";
import { TooltipProvider } from "@/components/ui/tooltip";
import { listAccounts } from "@/features/accounts/server/account-store";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import { listFavorites } from "@/features/favorites/server/favorite-store";
import { AutoRefresh } from "@/features/automation/components/auto-refresh";
import { AppRail } from "@/features/navigation/components/app-rail";
import { CommandPalette } from "@/features/navigation/components/command-palette";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"] });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Chaveiro",
  description: "Todas as suas contas do GitHub, organizações e repositórios num lugar só.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const favorites = new Set(listFavorites());
  const all = mergeByRepository(listRepositoryRecords());
  const repositories = all
    .map((r) => ({ id: r.githubId, fullName: `${r.owner}/${r.name}`, favorite: favorites.has(r.githubId) }))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const accounts = new Map(listAccounts().map((a) => [a.id, a.login]));
  const repos = Object.fromEntries(
    all.map((r) => [
      r.githubId,
      {
        fullName: `${r.owner}/${r.name}`,
        description: r.description,
        language: r.language,
        private: r.private,
        pushedAt: r.pushedAt,
        ciState: r.ciState,
        access: r.access.map((a) => ({ login: accounts.get(a.accountId) ?? "?", permission: a.permission })),
      },
    ]),
  );
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const directory = { repos, logins: [...accounts.values()], now: Date.now() };
  return (
    <html lang="pt-BR" className={`${body.variable} ${code.variable} antialiased`}>
      <body className="flex h-dvh flex-col-reverse md:flex-row">
        <TooltipProvider delay={250}>
          <DirectoryProvider value={directory}>
        <AppRail />
        <AutoRefresh />
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</div>
        <CommandPalette repositories={repositories} />
          </DirectoryProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
