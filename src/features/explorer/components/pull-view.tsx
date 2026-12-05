import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";
import { repoHref } from "../lib/paths";
import { listPullFiles, readChecks, readPull, readTimeline } from "../server/pull";
import { ChecksPanel } from "./checks-panel";
import { FileChange } from "./commit-detail";
import { Empty, panel } from "./panel";
import { Comment } from "./timeline";

type Props = {
  id: number;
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

export async function PullView({ id, target, number, files, now }: Props) {
  const pull = await readPull(target, number);
  const state = STATE[pull.state];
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
          <ExternalLink /> Revisar no GitHub
        </a>
      </div>
      <nav aria-label="Seções do pull request" className="flex gap-4 border-b">
        <Link href={repoHref(id, { tab: "prs", pull: number })} aria-current={files ? undefined : "page"} className={tab}>
          Conversa
        </Link>
        <Link href={repoHref(id, { tab: "prs", pull: number, view: "arquivos" })} aria-current={files ? "page" : undefined} className={tab}>
          Arquivos <span className="text-xs">{pull.changedFiles}</span>{" "}
          <span className="text-xs text-emerald-500">+{pull.additions}</span>{" "}
          <span className="text-xs text-destructive">-{pull.deletions}</span>
        </Link>
      </nav>
      {files ? await changes() : await conversation()}
    </div>
  );

  async function changes() {
    const list = await listPullFiles(target, number);
    if (list.length === 0) return <Empty>Nenhum arquivo alterado.</Empty>;
    return list.map((file, index) => <FileChange key={file.filename} file={file} open={index < 15} />);
  }

  async function conversation() {
    const [timeline, checks] = await Promise.all([
      readTimeline(target, number),
      readChecks(target, number).catch((error) => {
        console.error(error);
        return null;
      }),
    ]);
    const repo = { owner: target.owner, name: target.name, branch: pull.to };
    return (
      <>
        {pull.body ? (
          <Comment repo={repo} now={now} verb="descreveu" item={{ key: "body", author: pull.author, date: pull.createdAt, body: pull.body }} />
        ) : (
          <p className={`${panel} p-4 text-sm text-muted-foreground`}>Sem descrição.</p>
        )}
        <ChecksPanel checks={checks} />
        {timeline.map((item) => (
          <Comment key={item.key} item={item} repo={repo} now={now} />
        ))}
        {timeline.length === 0 && <p className="text-sm text-muted-foreground">Ainda não há comentários nem revisões.</p>}
      </>
    );
  }
}
