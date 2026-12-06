import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Bone, CommentsSkeleton, DiffSkeleton } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";
import { repoHref, type RepoName } from "../lib/paths";
import { PullActions } from "@/features/interact/components/pull-actions";
import { actingAccounts } from "@/features/interact/server/accounts";
import { listPullFiles, readChecks, readPull, readTimeline } from "../server/pull";
import { Avatar } from "@/components/ui/avatar";
import { ChecksPanel } from "./checks-panel";
import { FileChange } from "./commit-detail";
import { Empty, panel } from "./panel";
import { Comment } from "./timeline";

type Props = {
  id: number; repoName: RepoName;
  target: { accountId: number; owner: string; name: string };
  number: number;
  files: boolean;
  now: number;
};

const STATE = {
  open: { label: "Aberto", style: "bg-emerald-500/15 text-emerald-500" },
  draft: { label: "Rascunho", style: "bg-muted text-muted-foreground" },
  merged: { label: "Mesclado", style: "bg-primary/15 text-primary" },
  closed: { label: "Fechado", style: "bg-destructive/15 text-destructive" },
};

export async function PullView({ id, repoName, target, number, files, now }: Props) {
  const pull = await readPull(target, number);
  const state = STATE[pull.state];
  const repo = { owner: target.owner, name: target.name, branch: pull.to };
  const tab =
    "border-b-2 border-transparent px-1 pb-2 text-sm text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground";

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold break-words">
            {pull.title} <span className="font-normal text-muted-foreground">#{pull.number}</span>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${state.style}`}>{state.label}</span>
            <span>
              {pull.author} quer levar {pull.commits} commit(s) de <code className="font-mono text-xs break-all">{pull.from}</code> para{" "}
              <code className="font-mono text-xs break-all">{pull.to}</code>, aberto {timeAgo(pull.createdAt, now)}
            </span>
          </p>
          {pull.conflicts && <p className="mt-1 text-sm text-destructive">Há conflitos com a branch de destino.</p>}
        </div>
        <a href={pull.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ExternalLink /> Abrir no GitHub
        </a>
      </div>
      <nav aria-label="Seções do pull request" className="flex gap-4 border-b">
        <Link href={repoHref(repoName, { tab: "prs", pull: number })} aria-current={files ? undefined : "page"} className={tab}>
          Conversa
        </Link>
        <Link href={repoHref(repoName, { tab: "prs", pull: number, view: "files" })} aria-current={files ? "page" : undefined} className={tab}>
          Arquivos <span className="text-xs">{pull.changedFiles}</span>{" "}
          <span className="text-xs text-emerald-500">+{pull.additions}</span>{" "}
          <span className="text-xs text-destructive">-{pull.deletions}</span>
        </Link>
      </nav>
      {files ? (
        <Suspense fallback={<DiffSkeleton files={3} />}>
          <Changes target={target} number={number} />
        </Suspense>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="grid grid-cols-1 gap-4">
            {pull.body ? (
              <Comment repo={repo} now={now} verb="descreveu" item={{ key: "body", author: pull.author, date: pull.createdAt, body: pull.body }} />
            ) : (
              <p className={`${panel} p-4 text-sm text-muted-foreground`}>Sem descrição.</p>
            )}
            <Suspense fallback={<CommentsSkeleton />}>
              <Conversation target={target} number={number} repo={repo} now={now} />
            </Suspense>
            <PullActions
              githubId={id}
              number={number}
              fullName={`${target.owner}/${target.name}`}
              accounts={actingAccounts(id)}
              open={pull.state === "open" || pull.state === "draft"}
              mergeable={pull.state === "open" && !pull.conflicts}
              author={pull.author}
              headSha={pull.headSha}
              base={pull.to}
            />
          </div>
          <aside className="order-first grid gap-3 lg:sticky lg:top-4 lg:order-none">
            <Suspense fallback={<Bone className="h-28 rounded-xl" />}>
              <Checks target={target} number={number} />
            </Suspense>
            <dl className={`${panel} grid gap-3 p-4 text-sm`}>
              <Detail term="Autor">
                <Avatar login={pull.author} /> {pull.author}
              </Detail>
              <Detail term="Destino">
                <code className="font-mono text-xs break-all">{pull.to}</code>
              </Detail>
              <Detail term="Origem">
                <code className="font-mono text-xs break-all">{pull.from}</code>
              </Detail>
              <Detail term="Tamanho">
                {pull.commits} commit(s), {pull.changedFiles} arquivo(s)
              </Detail>
              <ChangeBar additions={pull.additions} deletions={pull.deletions} />
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5">{children}</dd>
    </div>
  );
}

/** Proporção entre o que entrou e o que saiu. */
function ChangeBar({ additions, deletions }: { additions: number; deletions: number }) {
  const total = additions + deletions || 1;
  return (
    <div className="grid gap-1">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <span className="bg-emerald-500" style={{ width: `${(additions / total) * 100}%` }} />
        <span className="bg-destructive" style={{ width: `${(deletions / total) * 100}%` }} />
      </div>
      <p className="flex justify-between text-xs">
        <span className="text-emerald-500">+{additions}</span>
        <span className="text-destructive">-{deletions}</span>
      </p>
    </div>
  );
}

type Part = { target: Props["target"]; number: number };

async function Changes({ target, number }: Part) {
  const list = await listPullFiles(target, number);
  if (list.length === 0) return <Empty>Nenhum arquivo alterado.</Empty>;
  return (
    <div className="grid grid-cols-1 gap-4">
      {list.map((file, index) => (
        <FileChange key={file.filename} file={file} open={index < 15} />
      ))}
    </div>
  );
}

async function Checks({ target, number }: Part) {
  const checks = await readChecks(target, number).catch((error) => {
    console.error(error);
    return null;
  });
  return <ChecksPanel checks={checks} />;
}

async function Conversation({ target, number, repo, now }: Part & { repo: React.ComponentProps<typeof Comment>["repo"]; now: number }) {
  const timeline = await readTimeline(target, number).catch((error: Error) => error);
  if (timeline instanceof Error) {
    return (
      <p role="alert" className={`${panel} p-4 text-sm`}>
        {timeline.message}
      </p>
    );
  }
  if (timeline.length === 0) return <p className="text-sm text-muted-foreground">Ainda não há comentários nem revisões.</p>;
  return (
    <div className="grid grid-cols-1 gap-4">
      {timeline.map((item) => (
        <Comment key={item.key} item={item} repo={repo} now={now} />
      ))}
    </div>
  );
}
