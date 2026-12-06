import { History } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/features/clone/components/copy-button";
import { formatSize, timeAgo } from "@/lib/format";
import { repoHref, type RepoName } from "../lib/paths";
import type { Content, LastCommits } from "../server/explorer";
import { Avatar } from "@/components/ui/avatar";
import { CodeView } from "./code-view";
import { panel } from "./panel";

type Props = {
  repoName: RepoName;
  branch: string;
  path: string;
  content: Exclude<Content, { kind: "dir" }>;
  commits: LastCommits | null;
  now: number;
};

export function FileView({ repoName, branch, path, content, commits, now }: Props) {
  const filename = path.split("/").at(-1) ?? "";
  const latest = commits?.folder;
  return (
    <section className={panel}>
      {latest && (
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2 text-sm">
          <Avatar login={latest.login} name={latest.author} />
          <span className="font-medium">{latest.author}</span>
          <Link href={repoHref(repoName, { ref: branch, commit: latest.sha })} prefetch={false} className="min-w-0 flex-1 truncate text-muted-foreground hover:text-primary hover:underline">
            {latest.message}
          </Link>
          <span className="text-xs text-muted-foreground">{timeAgo(latest.date, now)}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2 text-xs text-muted-foreground">
        <span className="flex-1">{formatSize(content.size)}</span>
        <Link href={repoHref(repoName, { ref: branch, tab: "commits", path })} prefetch={false} className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <History /> Histórico
        </Link>
        {content.kind === "text" && <CopyButton text={content.text} label="Copiar conteúdo" />}
      </div>
      {content.kind === "text" && <CodeView text={content.text} filename={filename} />}
      {content.kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={content.src} alt={filename} className="mx-auto max-w-full p-6" />
      )}
      {content.kind === "unsupported" && <p className="p-6 text-sm">{content.reason} Abra pelo GitHub.</p>}
    </section>
  );
}
