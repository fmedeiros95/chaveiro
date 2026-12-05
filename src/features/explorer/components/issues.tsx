import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { IssueActions } from "@/features/interact/components/issue-actions";
import { actingAccounts } from "@/features/interact/server/accounts";
import { timeAgo } from "@/lib/format";
import { listComments, readIssue } from "../server/issues";
import { Labels, StateIcon } from "./issue-parts";
import { Comment } from "./timeline";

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
