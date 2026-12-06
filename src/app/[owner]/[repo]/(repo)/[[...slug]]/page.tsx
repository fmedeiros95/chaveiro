import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CommitSkeleton, CommitsSkeleton, FilesSkeleton, PullSkeleton } from "@/components/layout/skeleton";
import { CommitView } from "@/features/explorer/components/commit-detail";
import { CommitList } from "@/features/explorer/components/commit-list";
import { FilesTab } from "@/features/explorer/components/files-tab";
import { IssueList } from "@/features/explorer/components/issue-list";
import { IssueView } from "@/features/explorer/components/issues";
import { RunList } from "@/features/explorer/components/run-list";
import { RunView } from "@/features/explorer/components/runs";
import { listIssues } from "@/features/explorer/server/issues";
import { listRuns } from "@/features/explorer/server/runs";
import { PullList } from "@/features/explorer/components/pull-list";
import { PullView } from "@/features/explorer/components/pull-view";
import { parseRepoSegments, repoHref, toSegments, type RepoName, type RepoRoute } from "@/features/explorer/lib/paths";
import { defaultBranch, listCommits, listPulls, readCommit } from "@/features/explorer/server/explorer";
import { findRepositoryRecordsByName } from "@/features/repositories/server/repository-store";
import { GitHubError } from "@/server/github/client";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const back = "flex w-fit items-center gap-1.5 text-sm text-primary hover:underline";

/** Chave que muda só quando muda o TIPO de tela: dentro dela, o conteúdo atual fica visível até o próximo chegar. */
function viewKey(route: RepoRoute) {
  if (route.view === "commit") return `commit:${route.sha}`;
  if (route.view === "pull") return `pr:${route.number}`;
  if (route.view === "issue") return `issue:${route.number}`;
  if (route.view === "run") return `run:${route.id}`;
  return route.view === "list" ? route.tab : "files";
}

export default async function RepositoryPage({ params, searchParams }: PageProps<"/[owner]/[repo]/[[...slug]]">) {
  const { owner, repo: name, slug = [] } = await params;
  const repo = findRepositoryRecordsByName(owner, name)[0];
  if (!repo) notFound();
  const id = repo.githubId;
  const names: RepoName = { owner: repo.owner, name: repo.name };
  const route = parseRepoSegments(slug) ?? notFound();
  const target = { accountId: repo.accountId, owner: repo.owner, name: repo.name };

  const query = await searchParams;
  const ref = first(query.ref);
  const closed = first(query.state) === "closed";
  const now = Date.now();
  // Pasta de arquivos vem da URL; o histórico de commits ainda filtra por ?path=.
  const path = route.view === "files" ? route.path : (first(query.path) ?? "");

  const fallback =
    route.view === "commit" ? <CommitSkeleton /> : route.view === "pull" ? <PullSkeleton /> : route.view === "files" ? <FilesSkeleton /> : <CommitsSkeleton toolbar={false} />;

  return (
    <Suspense key={viewKey(route)} fallback={fallback}>
      <Body />
    </Suspense>
  );

  async function Body() {
    try {
      if (route.view === "commit") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(names, { tab: "commits" })} className={back}>
              <ArrowLeft className="size-3.5" /> Commits
            </Link>
            <CommitView repoName={names} commit={await readCommit(target, route.sha)} now={now} />
          </div>
        );
      }
      if (route.view === "pull") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(names, { tab: "prs" })} className={back}>
              <ArrowLeft className="size-3.5" /> Pull requests
            </Link>
            {await PullView({ id, repoName: names, target, number: route.number, files: route.files, now })}
          </div>
        );
      }
      if (route.view === "issue") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(names, { tab: "issues" })} className={back}>
              <ArrowLeft className="size-3.5" /> Issues
            </Link>
            {await IssueView({ id, target, number: route.number, now })}
          </div>
        );
      }
      if (route.view === "run") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(names, { tab: "actions" })} className={back}>
              <ArrowLeft className="size-3.5" /> Execuções
            </Link>
            {await RunView({ id, repoName: names, target, runId: route.id, fullLog: Math.max(0, Math.trunc(Number(first(query.log))) || 0), now })}
          </div>
        );
      }
      if (route.view === "list" && route.tab === "issues") {
        const initial = await listIssues(target, closed ? "closed" : "open");
        return <IssueList key={String(closed)} id={id} repoName={names} closed={closed} now={now} initial={initial} />;
      }
      if (route.view === "list" && route.tab === "actions") return <RunList id={id} repoName={names} now={now} initial={await listRuns(target)} />;
      toSegments(path);
      const branch = ref ?? (await defaultBranch(target));
      if (route.view === "list" && route.tab === "commits") {
        const initial = await listCommits(target, branch, { path });
        return <CommitList key={`${branch}:${path}`} id={id} repoName={names} branch={branch} path={path} now={now} initial={initial} />;
      }
      if (route.view === "list" && route.tab === "prs") {
        const initial = await listPulls(target, closed ? "closed" : "open");
        return <PullList key={String(closed)} id={id} repoName={names} branch={branch} closed={closed} now={now} initial={initial} />;
      }
      return <div className="grid grid-cols-1 gap-4">{await FilesTab({ id, repoName: names, target, branch, path, now })}</div>;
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
