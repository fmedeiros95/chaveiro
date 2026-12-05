import { ExternalLink } from "lucide-react";
import { Suspense } from "react";
import { Bone } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { RerunButton } from "@/features/interact/components/rerun-button";
import { actingAccounts } from "@/features/interact/server/accounts";
import { timeAgo } from "@/lib/format";
import { listAnnotations, listJobs, readJobLog, readRun } from "../server/runs";
import { panel } from "./panel";
import { State } from "./run-state";

// Cada log pode ter vários MB: só os primeiros que falharam.
const MAX_LOGS = 3;

type Target = { accountId: number; owner: string; name: string };

export async function RunView({ id, target, runId, now }: { id: number; target: Target; runId: number; now: number }) {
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
        return (
          <section key={job.id} className={panel}>
            <div className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <State state={job.state} />
              <span className="min-w-0 flex-1 truncate font-medium">{job.name}</span>
              <a href={job.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                Log completo
              </a>
            </div>
            {job.failedSteps.length > 0 && <p className="border-t px-4 py-2 text-xs text-destructive">Falhou em: {job.failedSteps.join(", ")}</p>}
            {index >= 0 && index < MAX_LOGS && (
              <Suspense fallback={<div className="border-t p-4"><Bone className="h-32" /></div>}>
                <Log target={target} jobId={job.id} />
              </Suspense>
            )}
          </section>
        );
      })}
    </div>
  );
}

async function Log({ target, jobId }: { target: Target; jobId: number }) {
  const log = await readJobLog(target, jobId);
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
  return (
    <details open className="border-t">
      <summary className="cursor-pointer px-4 py-2 text-xs text-muted-foreground">Fim do log</summary>
      <pre className="max-h-96 overflow-auto border-t bg-background p-4 font-mono text-xs leading-5">{log}</pre>
    </details>
  );
}
