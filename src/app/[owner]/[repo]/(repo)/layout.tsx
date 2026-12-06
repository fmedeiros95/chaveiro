import { ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Bone } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { accountColor } from "@/features/accounts/account-color";
import { listAccounts } from "@/features/accounts/server/account-store";
import { CiBadge } from "@/features/ci/components/ci-badge";
import { CloneDialog } from "@/features/clone/components/clone-dialog";
import { Avatar } from "@/components/ui/avatar";
import { EditorShortcut } from "@/features/editor/components/editor-shortcut";
import { RepoNav } from "@/features/explorer/components/repo-nav";
import { repoHref, type RepoName } from "@/features/explorer/lib/paths";
import { defaultBranch, listBranches } from "@/features/explorer/server/explorer";
import { BackToList } from "@/features/repositories/components/back-to-list";
import { languageColor } from "@/features/repositories/lib/language-color";
import { findRepositoryRecordsByName } from "@/features/repositories/server/repository-store";
import { timeAgo } from "@/lib/format";

const ROLE = { admin: "administra", write: "escreve", read: "só lê" };
const chip = "flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5";

export default async function RepositoryLayout({ params, children }: LayoutProps<"/[owner]/[repo]">) {
  const { owner, repo: name } = await params;
  // Dono e nome vêm do banco, nunca da URL.
  const records = findRepositoryRecordsByName(owner, name);
  if (records.length === 0) notFound();

  const repo = records[0];
  const accounts = listAccounts().filter((a) => records.some((r) => r.accountId === a.id));
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <BackToList />
      <Suspense>
        <EditorShortcut repo={{ owner: repo.owner, name: repo.name }} />
      </Suspense>
      <header className="flex flex-wrap items-start gap-3">
        <Avatar login={repo.owner} className="size-12 rounded-xl!" />
        <div className="min-w-0 flex-[1_1_12rem]">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight break-all">
            <Link href={repoHref(repo)}>
              <span className="font-normal text-muted-foreground">{repo.owner}/</span>
              {repo.name}
            </Link>
            {repo.private && <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="privado" />}
          </h1>
          {repo.description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{repo.description}</p>}
          <ul className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <li className={chip}>{repo.private ? "Privado" : "Público"}</li>
            {repo.archived && <li className={chip}>Arquivado</li>}
            {repo.fork && <li className={chip}>Fork</li>}
            {repo.language && (
              <li className={chip}>
                <span className="size-2 rounded-full" style={{ background: languageColor(repo.language) }} />
                {repo.language}
              </li>
            )}
            {repo.ciState && (
              <li className={chip}>
                <CiBadge state={repo.ciState} /> CI
              </li>
            )}
            {repo.pushedAt && <li className={chip}>Push {timeAgo(repo.pushedAt, now)}</li>}
            {accounts.map((account) => (
              <li key={account.id} className={chip}>
                <span className="size-2 rounded-full" style={{ background: accountColor(account.id) }} />
                {account.login}: {ROLE[records.find((r) => r.accountId === account.id)!.permission]}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex w-full flex-wrap gap-2 md:w-auto">
          <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <ExternalLink /> Abrir no GitHub
          </a>
          <CloneDialog githubId={repo.githubId} owner={repo.owner} name={repo.name} accounts={accounts} />
        </div>
      </header>
      <Suspense fallback={<Bone className="h-10 w-full" />}>
        <Nav repo={{ owner: repo.owner, name: repo.name }} target={{ accountId: repo.accountId, owner: repo.owner, name: repo.name }} />
      </Suspense>
      {children}
    </main>
  );
}

async function Nav({ repo, target }: { repo: RepoName; target: { accountId: number; owner: string; name: string } }) {
  // Se o GitHub falhar, o conteúdo da página já mostra o motivo.
  const data = await Promise.all([listBranches(target), defaultBranch(target)]).catch(() => null);
  return data && <RepoNav repoName={repo} branches={data[0]} defaultBranch={data[1]} />;
}
