import { CircleCheck, CircleDot, ExternalLink, MessageSquare } from "lucide-react";
import Link from "next/link";
import { LinkPending } from "@/components/layout/link-pending";
import { buttonVariants } from "@/components/ui/button";
import { IssueActions } from "@/features/interact/components/issue-actions";
import { actingAccounts } from "@/features/interact/server/accounts";
import { timeAgo } from "@/lib/format";
import { repoHref } from "../lib/paths";
import { listComments, readIssue, type Issue } from "../server/issues";
import { Empty, panel } from "./panel";
import { Comment } from "./timeline";

const filter = "flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

function Labels({ labels }: { labels: Issue["labels"] }) {
  return labels.map((label) => (
    <span key={label.name} className="rounded-full border px-2 text-[0.6875rem]" style={{ borderColor: `#${label.color}`, background: `#${label.color}26` }}>
      {label.name}
    </span>
  ));
}

const StateIcon = ({ state }: { state: Issue["state"] }) =>
  state === "open" ? (
    <CircleDot className="size-4 shrink-0 text-emerald-500" aria-label="aberta" />
  ) : (
    <CircleCheck className="size-4 shrink-0 text-primary" aria-label="fechada" />
  );

export function IssueList({ id, issues, closed, now }: { id: number; issues: Issue[]; closed: boolean; now: number }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      <nav aria-label="Estado" className="flex gap-1">
        <Link href={repoHref(id, { tab: "issues" })} aria-current={closed ? undefined : "page"} className={filter}>
          Abertas <LinkPending />
        </Link>
        <Link href={repoHref(id, { tab: "issues", state: "closed" })} aria-current={closed ? "page" : undefined} className={filter}>
          Fechadas <LinkPending />
        </Link>
      </nav>
      {issues.length === 0 ? (
        <Empty>Nenhuma issue {closed ? "fechada" : "aberta"}.</Empty>
      ) : (
        <ul className={`divide-y ${panel}`}>
          {issues.map((issue) => (
            <li key={issue.number} className="flex gap-3 px-4 py-2.5 hover:bg-muted/50">
              <span className="mt-0.5">
                <StateIcon state={issue.state} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Link href={repoHref(id, { tab: "issues", issue: issue.number })} prefetch={false} className="font-medium break-words hover:text-primary hover:underline">
                    {issue.title} <span className="inline-block align-middle"><LinkPending /></span>
                  </Link>
                  <Labels labels={issue.labels} />
                </p>
                <p className="text-xs text-muted-foreground">
                  #{issue.number} de {issue.author}, atualizada {timeAgo(issue.updatedAt, now)}
                </p>
              </div>
              {issue.comments > 0 && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MessageSquare className="size-3.5" /> {issue.comments}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Props = { id: number; target: { accountId: number; owner: string; name: string }; number: number; now: number };

export async function IssueView({ id, target, number, now }: Props) {
  const [issue, comments] = await Promise.all([readIssue(target, number), listComments(target, number)]);
  const repo = { owner: target.owner, name: target.name, branch: "HEAD" };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold break-words">
            {issue.title} <span className="font-normal text-muted-foreground">#{issue.number}</span>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <StateIcon state={issue.state} />
            {issue.state === "open" ? "Aberta" : "Fechada"}, criada {timeAgo(issue.createdAt, now)}
            <Labels labels={issue.labels} />
          </p>
        </div>
        <a href={issue.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ExternalLink /> Abrir no GitHub
        </a>
      </div>
      <Comment repo={repo} now={now} verb="descreveu" item={{ key: "body", author: issue.author, date: issue.createdAt, body: issue.body }} />
      {comments.map((item) => (
        <Comment key={item.key} item={item} repo={repo} now={now} />
      ))}
      <IssueActions githubId={id} number={number} fullName={`${target.owner}/${target.name}`} accounts={actingAccounts(id)} open={issue.state === "open"} />
    </div>
  );
}
