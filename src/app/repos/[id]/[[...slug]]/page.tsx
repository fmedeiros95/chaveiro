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
import { parseRepoSegments, repoHref, toSegments, type RepoRoute } from "@/features/explorer/lib/paths";
import { defaultBranch, listCommits, listPulls, readCommit } from "@/features/explorer/server/explorer";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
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

export default async function RepositoryPage({ params, searchParams }: PageProps<"/repos/[id]/[[...slug]]">) {
  const { id: rawId, slug = [] } = await params;
  const id = Number(rawId);
  const repo = Number.isSafeInteger(id) ? findRepositoryRecords(id)[0] : undefined;
  if (!repo) notFound();
  const route = parseRepoSegments(slug) ?? notFound();
  const target = { accountId: repo.accountId, owner: repo.owner, name: repo.name };

  const query = await searchParams;
  const ref = first(query.ref);
  const closed = first(query.estado) === "fechados";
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
            <Link href={repoHref(id, { tab: "commits" })} className={back}>
              <ArrowLeft className="size-3.5" /> Commits
            </Link>
            <CommitView id={id} commit={await readCommit(target, route.sha)} now={now} />
          </div>
        );
      }
      if (route.view === "pull") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "prs" })} className={back}>
              <ArrowLeft className="size-3.5" /> Pull requests
            </Link>
            {await PullView({ id, target, number: route.number, files: route.files, now })}
          </div>
        );
      }
      if (route.view === "issue") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "issues" })} className={back}>
              <ArrowLeft className="size-3.5" /> Issues
            </Link>
            {await IssueView({ id, target, number: route.number, now })}
          </div>
        );
      }
      if (route.view === "run") {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "actions" })} className={back}>
              <ArrowLeft className="size-3.5" /> Execuções
            </Link>
            {await RunView({ id, target, runId: route.id, fullLog: Math.max(0, Math.trunc(Number(first(query.log))) || 0), now })}
          </div>
        );
      }
      if (route.view === "list" && route.tab === "issues") {
        const initial = await listIssues(target, closed ? "closed" : "open");
        return <IssueList key={String(closed)} id={id} closed={closed} now={now} initial={initial} />;
      }
      if (route.view === "list" && route.tab === "actions") return <RunList id={id} now={now} initial={await listRuns(target)} />;
      toSegments(path);
      const branch = ref ?? (await defaultBranch(target));
      if (route.view === "list" && route.tab === "commits") {
        const initial = await listCommits(target, branch, { path });
        return <CommitList key={`${branch}:${path}`} id={id} branch={branch} path={path} now={now} initial={initial} />;
      }
      if (route.view === "list" && route.tab === "prs") {
        const initial = await listPulls(target, closed ? "closed" : "open");
        return <PullList key={String(closed)} id={id} branch={branch} closed={closed} now={now} initial={initial} />;
      }
      return <div className="grid grid-cols-1 gap-4">{await FilesTab({ id, target, branch, path, now })}</div>;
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
