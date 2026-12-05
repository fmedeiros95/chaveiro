import { CircleCheck, CircleDot, CircleSlash, CircleX, ExternalLink, GitBranch } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { LinkPending } from "@/components/layout/link-pending";
import { Bone } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { RerunButton } from "@/features/interact/components/rerun-button";
import { actingAccounts } from "@/features/interact/server/accounts";
import { timeAgo } from "@/lib/format";
import { repoHref } from "../lib/paths";
import type { RunState } from "../lib/runs";
import { listJobs, readJobLog, readRun, type Run } from "../server/runs";
import { Empty, panel } from "./panel";

const LOOK = {
  success: { Icon: CircleCheck, color: "text-emerald-500", label: "passou" },
  failure: { Icon: CircleX, color: "text-destructive", label: "falhou" },
  pending: { Icon: CircleDot, color: "text-amber-500", label: "rodando" },
  skipped: { Icon: CircleSlash, color: "text-muted-foreground", label: "pulado ou cancelado" },
};
// Cada log pode ter vários MB: só os primeiros que falharam.
const MAX_LOGS = 3;

function State({ state }: { state: RunState }) {
  const { Icon, color, label } = LOOK[state];
  return <Icon className={`size-4 shrink-0 ${color}`} aria-label={label} />;
}

export function RunList({ id, runs, now }: { id: number; runs: Run[]; now: number }) {
  if (runs.length === 0) return <Empty>Esse repositório não tem execuções do GitHub Actions.</Empty>;
  return (
    <ul className={`divide-y ${panel}`}>
      {runs.map((run) => (
        <li key={run.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50">
          <State state={run.state} />
          <div className="min-w-0 flex-1">
            <Link href={repoHref(id, { tab: "actions", run: run.id })} prefetch={false} className="block truncate text-sm font-medium hover:text-primary hover:underline">
              {run.title} <span className="inline-block align-middle"><LinkPending /></span>
            </Link>
            <p className="text-xs text-muted-foreground">
              {run.workflow}, {run.event}, {timeAgo(run.createdAt, now)}
            </p>
          </div>
          <span className="hidden max-w-56 items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 font-mono text-xs sm:flex">
            <GitBranch className="size-3 shrink-0" />
            <span className="truncate">{run.branch}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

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
  if (log === null) return <p className="border-t px-4 py-2 text-xs text-muted-foreground">O log não está mais disponível.</p>;
  return (
    <details open className="border-t">
      <summary className="cursor-pointer px-4 py-2 text-xs text-muted-foreground">Fim do log</summary>
      <pre className="max-h-96 overflow-auto border-t bg-background p-4 font-mono text-xs leading-5">{log}</pre>
    </details>
  );
}
