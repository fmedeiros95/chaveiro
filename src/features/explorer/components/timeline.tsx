import { timeAgo } from "@/lib/format";
import { parsePatch } from "../lib/paths";
import type { TimelineItem } from "../lib/pull";
import { Avatar } from "@/components/ui/avatar";
import { Markdown } from "./markdown";
import { panel } from "./panel";

const REVIEW = {
  approved: { text: "aprovou", color: "text-emerald-500" },
  changes: { text: "pediu mudanças", color: "text-destructive" },
  commented: { text: "revisou", color: "text-muted-foreground" },
  dismissed: { text: "teve a revisão descartada", color: "text-muted-foreground" },
};
const LINE = { add: "bg-emerald-500/12", del: "bg-red-500/12", hunk: "text-muted-foreground", context: "" };

type Repo = { owner: string; name: string; branch: string };

export function Comment({ item, repo, now, verb = "comentou" }: { item: TimelineItem; repo: Repo; now: number; verb?: string }) {
  const review = item.review && REVIEW[item.review];
  return (
    <article className={panel}>
      <header className="flex flex-wrap items-center gap-2 bg-muted/50 px-4 py-2 text-sm">
        <Avatar login={item.author} />
        <span className="font-medium">{item.author}</span>
        <span className={review?.color ?? "text-muted-foreground"}>{review?.text ?? verb}</span>
        <span className="text-xs text-muted-foreground">{timeAgo(item.date, now)}</span>
      </header>
      {item.file && (
        <div className="overflow-x-auto border-t font-mono text-xs leading-5">
          <p className="px-4 py-1 break-all text-muted-foreground">{item.file.path}</p>
          <div className="w-max min-w-full">
            {parsePatch(item.file.hunk).map((line, i) => (
              <div key={i} className={`px-4 whitespace-pre ${LINE[line.kind]}`}>
                {line.text || " "}
              </div>
            ))}
          </div>
        </div>
      )}
      {item.body && (
        <div className="border-t p-4">
          <Markdown text={item.body} owner={repo.owner} name={repo.name} branch={repo.branch} folder="" />
        </div>
      )}
    </article>
  );
}
