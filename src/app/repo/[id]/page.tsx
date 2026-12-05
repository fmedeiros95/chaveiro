import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { listAccounts } from "@/features/accounts/server/account-store";
import { CloneDialog } from "@/features/clone/components/clone-dialog";
import { BranchSelect } from "@/features/explorer/components/branch-select";
import { CommitView } from "@/features/explorer/components/commit-detail";
import { CommitList } from "@/features/explorer/components/commit-list";
import { FilesTab } from "@/features/explorer/components/files-tab";
import { PullView } from "@/features/explorer/components/pull-view";
import { PullList } from "@/features/explorer/components/pull-list";
import { repoHref, toSegments } from "@/features/explorer/lib/paths";
import { defaultBranch, listBranches, listCommits, listPulls, readCommit } from "@/features/explorer/server/explorer";
import { BackToList } from "@/features/repositories/components/back-to-list";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { GitHubError } from "@/server/github/client";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const TABS = [
  { value: undefined, label: "Arquivos" },
  { value: "commits", label: "Commits" },
  { value: "prs", label: "Pull requests" },
] as const;

export default async function RepositoryPage({ params, searchParams }: PageProps<"/repo/[id]">) {
  const id = Number((await params).id);
  // Dono e nome vêm do banco, nunca da URL.
  const records = Number.isSafeInteger(id) ? findRepositoryRecords(id) : [];
  if (records.length === 0) notFound();

  const repo = records[0];
  const target = { accountId: repo.accountId, owner: repo.owner, name: repo.name };
  const accounts = listAccounts().filter((a) => records.some((r) => r.accountId === a.id));

  const query = await searchParams;
  const path = first(query.path) ?? "";
  const sha = first(query.commit);
  const aba = first(query.aba);
  const tab = aba === "commits" || aba === "prs" ? aba : undefined;
  const page = Math.max(1, Math.trunc(Number(first(query.pagina))) || 1);
  const closed = first(query.estado) === "fechados";
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <BackToList />
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight break-all">
            <Link href={repoHref(id)}>
              <span className="font-normal text-muted-foreground">{repo.owner}/</span>
              {repo.name}
            </Link>
            {repo.private && <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="privado" />}
          </h1>
          {repo.description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{repo.description}</p>}
        </div>
        <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ExternalLink /> Abrir no GitHub
        </a>
        <CloneDialog githubId={id} owner={repo.owner} name={repo.name} accounts={accounts} />
      </header>
      {await body()}
    </main>
  );

  async function body() {
    try {
      const pull = Number(first(query.pr));
      if (tab === "prs" && Number.isSafeInteger(pull) && pull > 0) {
        return (
          <>
            <Link href={repoHref(id, { tab: "prs" })} className="flex w-fit items-center gap-1.5 text-sm text-primary hover:underline">
              <ArrowLeft className="size-3.5" /> Pull requests
            </Link>
            {await PullView({ id, target, number: pull, files: first(query.ver) === "arquivos", now })}
          </>
        );
      }
      if (sha) {
        return (
          <>
            <Link href={repoHref(id, { tab: "commits" })} className="flex w-fit items-center gap-1.5 text-sm text-primary hover:underline">
              <ArrowLeft className="size-3.5" /> Commits
            </Link>
            <CommitView id={id} commit={await readCommit(target, sha)} now={now} />
          </>
        );
      }
      toSegments(path);
      const [branch, branches] = await Promise.all([first(query.ref) ?? defaultBranch(target), listBranches(target)]);
      return (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b">
            <nav className="flex gap-4" aria-label="Seções do repositório">
              {TABS.map(({ value, label }) => (
                <Link
                  key={label}
                  href={repoHref(id, { ref: branch, tab: value })}
                  aria-current={tab === value ? "page" : undefined}
                  className="border-b-2 border-transparent px-1 pb-2 text-sm text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                >
                  {label}
                </Link>
              ))}
            </nav>
            {tab !== "prs" && (
              <div className="pb-2">
                <BranchSelect id={id} branches={branches} current={branch} tab={tab} />
              </div>
            )}
          </div>
          {tab === "commits" ? (
            <CommitList id={id} branch={branch} path={path} page={page} now={now} commits={await listCommits(target, branch, { path, page })} />
          ) : tab === "prs" ? (
            <PullList id={id} branch={branch} closed={closed} now={now} pulls={await listPulls(target, closed ? "closed" : "open")} />
          ) : (
            await FilesTab({ id, target, branch, path, now })
          )}
        </>
      );
    } catch (error) {
      if (!(error instanceof GitHubError) && !(error instanceof Error && error.message === "Caminho inválido.")) throw error;
      return (
        <p role="alert" className="rounded-xl border bg-card p-6 text-sm">
          {error.message}
        </p>
      );
    }
  }
}
