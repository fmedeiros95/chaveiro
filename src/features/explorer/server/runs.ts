import "server-only";
import { readToken } from "@/features/accounts/server/account-store";
import { getJson, getText } from "@/server/github/client";
import { logTail, runState, type RunState } from "../lib/runs";

type Target = { accountId: number; owner: string; name: string };
export type Run = { id: number; title: string; workflow: string; branch: string; event: string; state: RunState; createdAt: string; url: string };
export type Job = { id: number; name: string; state: RunState; failedSteps: string[]; url: string };

type RawRun = {
  id: number;
  display_title: string;
  name: string;
  head_branch: string | null;
  event: string;
  status: string;
  conclusion: string | null;
  created_at: string;
  html_url: string;
};

const base = ({ owner, name }: Target) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions`;
const toRun = (r: RawRun): Run => ({
  id: r.id,
  title: r.display_title,
  workflow: r.name,
  branch: r.head_branch ?? "?",
  event: r.event,
  state: runState(r.status, r.conclusion),
  createdAt: r.created_at,
  url: r.html_url,
});

export async function listRuns(target: Target): Promise<Run[]> {
  const data = await getJson<{ workflow_runs: RawRun[] }>(readToken(target.accountId), `${base(target)}/runs?per_page=40`);
  return data.workflow_runs.map(toRun);
}

export const readRun = async (target: Target, runId: number) =>
  toRun(await getJson<RawRun>(readToken(target.accountId), `${base(target)}/runs/${runId}`));

export async function listJobs(target: Target, runId: number): Promise<Job[]> {
  const data = await getJson<{
    jobs: { id: number; name: string; status: string; conclusion: string | null; html_url: string; steps?: { name: string; conclusion: string | null }[] }[];
  }>(readToken(target.accountId), `${base(target)}/runs/${runId}/jobs?per_page=100`);
  return data.jobs.map((job) => ({
    id: job.id,
    name: job.name,
    state: runState(job.status, job.conclusion),
    failedSteps: (job.steps ?? []).filter((s) => s.conclusion === "failure").map((s) => s.name),
    url: job.html_url,
  }));
}

export async function readJobLog(target: Target, jobId: number): Promise<string | null> {
  // O GitHub apaga logs antigos; sem log, a página continua útil.
  return getText(readToken(target.accountId), `${base(target)}/jobs/${jobId}/logs`).then(logTail, () => null);
}
