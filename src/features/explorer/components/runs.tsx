import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Bone } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { RerunButton } from "@/features/interact/components/rerun-button";
import { actingAccounts } from "@/features/interact/server/accounts";
import { timeAgo } from "@/lib/format";
import { repoHref, type RepoName } from "../lib/paths";
import { LogView } from "./log-view";
import { listAnnotations, listJobs, readJobLog, readRun } from "../server/runs";
import { panel } from "./panel";
import { State } from "./run-state";

// Cada log pode ter vários MB: só os primeiros que falharam.
const MAX_LOGS = 3;

type Target = { accountId: number; owner: string; name: string };

export async function RunView({ id, repoName, target, runId, fullLog = 0, now }: { id: number; repoName: RepoName; target: Target; runId: number; fullLog?: number; now: number }) {
  const [run, jobs] = await Promise.all([readRun(target, runId), listJobs(target, runId)]);
  const failed = jobs.filter((job) => job.state === "failure");

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-xl font-semibold break-words">
            <State state={run.state} /> {run.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {run.workflow} em {run.branch}, {timeAgo(run.createdAt, now)}
          </p>
        </div>
        <a href={run.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ExternalLink /> Abrir no GitHub
        </a>
        {failed.length > 0 && (
          <RerunButton githubId={id} runId={runId} fullName={`${target.owner}/${target.name}`} accounts={actingAccounts(id)} />
        )}
      </div>
      {jobs.map((job) => {
        const index = failed.indexOf(job);
        const full = job.id === fullLog;
        return (
          <section key={job.id} id={`job-${job.id}`} className={panel}>
            <div className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <State state={job.state} />
              <span className="min-w-0 flex-1 truncate font-medium">{job.name}</span>
              <Link
                href={`${repoHref(repoName, { tab: "actions", run: runId, log: full ? undefined : job.id })}#job-${job.id}`}
                scroll={false}
                className="text-xs text-primary hover:underline"
              >
                {full ? "Fechar log" : "Log completo"}
              </Link>
              <a href={job.url} target="_blank" rel="noreferrer" title="Abrir no GitHub" className="text-muted-foreground hover:text-foreground">
                <ExternalLink className="size-3.5" />
              </a>
            </div>
            {job.failedSteps.length > 0 && <p className="border-t px-4 py-2 text-xs text-destructive">Falhou em: {job.failedSteps.join(", ")}</p>}
            {(full || (index >= 0 && index < MAX_LOGS)) && (
              <Suspense key={String(full)} fallback={<div className="border-t p-4"><Bone className="h-32" /></div>}>
                <Log target={target} jobId={job.id} full={full} />
              </Suspense>
            )}
          </section>
        );
      })}
    </div>
  );
}

async function Log({ target, jobId, full }: { target: Target; jobId: number; full: boolean }) {
  const log = await readJobLog(target, jobId, full);
  if (log === null) {
    const notes = await listAnnotations(target, jobId);
    return (
      <div className="grid gap-1 border-t px-4 py-2 text-xs">
        <p className="text-muted-foreground">O GitHub não tem log para este job.</p>
        {notes.map((note) => (
          <p key={note} className="break-words text-destructive">
            {note}
          </p>
        ))}
      </div>
    );
  }
  const last = log.at(-1);
  const total = last ? (last.lines.at(-1) ?? last.title)?.n ?? 0 : 0;
  return (
    <details open className="border-t">
      <summary className="cursor-pointer px-4 py-2 text-xs text-muted-foreground">
        {full ? `Log completo (${total} linhas)` : "Fim do log"}
      </summary>
      <LogView blocks={log} className={`border-t ${full ? "max-h-[75vh]" : "max-h-96"}`} />
    </details>
  );
}
