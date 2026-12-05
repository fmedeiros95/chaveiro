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
import { repoHref, toSegments } from "@/features/explorer/lib/paths";
import { defaultBranch, listCommits, listPulls, readCommit } from "@/features/explorer/server/explorer";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { GitHubError } from "@/server/github/client";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const back = "flex w-fit items-center gap-1.5 text-sm text-primary hover:underline";

export default async function RepositoryPage({ params, searchParams }: PageProps<"/repo/[id]">) {
  const id = Number((await params).id);
  const repo = Number.isSafeInteger(id) ? findRepositoryRecords(id)[0] : undefined;
  if (!repo) notFound();
  const target = { accountId: repo.accountId, owner: repo.owner, name: repo.name };

  const query = await searchParams;
  const path = first(query.path) ?? "";
  const sha = first(query.commit);
  const aba = first(query.aba);
  const tab = aba === "commits" || aba === "prs" || aba === "issues" || aba === "actions" ? aba : undefined;
  const issue = tab === "issues" ? Math.max(0, Math.trunc(Number(first(query.issue))) || 0) : 0;
  const run = tab === "actions" ? Math.max(0, Math.trunc(Number(first(query.run))) || 0) : 0;
  const pull = tab === "prs" ? Math.max(0, Math.trunc(Number(first(query.pr))) || 0) : 0;
  const closed = first(query.estado) === "fechados";
  const now = Date.now();

  // A chave só muda quando muda o TIPO de tela. Dentro dela (pastas, páginas,
  // filtros) o conteúdo atual fica visível até o próximo chegar.
  const view = sha ? `commit:${sha}` : pull ? `pr:${pull}` : issue ? `issue:${issue}` : run ? `run:${run}` : (tab ?? "files");
  const fallback = sha ? <CommitSkeleton /> : pull ? <PullSkeleton /> : tab ? <CommitsSkeleton toolbar={false} /> : <FilesSkeleton />;

  return (
    <Suspense key={view} fallback={fallback}>
      <Body />
    </Suspense>
  );

  async function Body() {
    try {
      if (sha) {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "commits" })} className={back}>
              <ArrowLeft className="size-3.5" /> Commits
            </Link>
            <CommitView id={id} commit={await readCommit(target, sha)} now={now} />
          </div>
        );
      }
      if (pull) {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "prs" })} className={back}>
              <ArrowLeft className="size-3.5" /> Pull requests
            </Link>
            {await PullView({ id, target, number: pull, files: first(query.ver) === "arquivos", now })}
          </div>
        );
      }
      if (issue) {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "issues" })} className={back}>
              <ArrowLeft className="size-3.5" /> Issues
            </Link>
            {await IssueView({ id, target, number: issue, now })}
          </div>
        );
      }
      if (run) {
        return (
          <div className="grid grid-cols-1 gap-4">
            <Link href={repoHref(id, { tab: "actions" })} className={back}>
              <ArrowLeft className="size-3.5" /> Execuções
            </Link>
            {await RunView({ id, target, runId: run, fullLog: Math.max(0, Math.trunc(Number(first(query.log))) || 0), now })}
          </div>
        );
      }
      if (tab === "issues") {
        const initial = await listIssues(target, closed ? "closed" : "open");
        return <IssueList key={String(closed)} id={id} closed={closed} now={now} initial={initial} />;
      }
      if (tab === "actions") return <RunList id={id} now={now} initial={await listRuns(target)} />;
      toSegments(path);
      const branch = first(query.ref) ?? (await defaultBranch(target));
      if (tab === "commits") {
        const initial = await listCommits(target, branch, { path });
        return <CommitList key={`${branch}:${path}`} id={id} branch={branch} path={path} now={now} initial={initial} />;
      }
      if (tab === "prs") {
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
