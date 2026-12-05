import Link from "next/link";
import { LinkPending } from "@/components/layout/link-pending";
import { CopyButton } from "@/features/clone/components/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, timeAgo } from "@/lib/format";
import { repoHref } from "../lib/paths";
import { COMMITS_PER_PAGE, type Commit } from "../server/explorer";
import { Avatar } from "./avatar";
import { Empty, panel } from "./panel";

type Props = { id: number; branch: string; path: string; page: number; commits: Commit[]; now: number };

export function CommitList({ id, branch, path, page, commits, now }: Props) {
  const days = Map.groupBy(commits, (commit) => formatDate(commit.date));
  const pageLink = (target: number) => repoHref(id, { ref: branch, tab: "commits", path, page: target });

  return (
    <div className="grid gap-4">
      {path && (
        <p className="text-sm text-muted-foreground">
          Histórico de <code className="font-mono text-foreground">{path}</code>.{" "}
          <Link href={repoHref(id, { ref: branch, tab: "commits" })} className="text-primary hover:underline">
            Ver todos os commits
          </Link>
        </p>
      )}
      {commits.length === 0 && <Empty>{page > 1 ? "Não há mais commits." : "Ainda não há commits."}</Empty>}
      {[...days].map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-1.5 text-xs font-medium text-muted-foreground">{day}</h2>
          <ul className={`divide-y ${panel}`}>
            {items.map((commit) => (
              <li key={commit.sha} className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/60">
                <Avatar login={commit.login} className="size-7" />
                <div className="min-w-0 flex-1">
                  <Link href={repoHref(id, { ref: branch, commit: commit.sha })} prefetch={false} className="block truncate font-medium hover:text-primary hover:underline">
                    {commit.message} <span className="inline-block align-middle"><LinkPending /></span>
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {commit.author}, {timeAgo(commit.date, now)}
                  </p>
                </div>
                <CopyButton text={commit.sha} label={commit.sha.slice(0, 7)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <nav aria-label="Páginas" className="flex justify-center gap-2">
        {page > 1 && (
          <Link href={pageLink(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Mais novos <LinkPending />
          </Link>
        )}
        {commits.length === COMMITS_PER_PAGE && (
          <Link href={pageLink(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Mais antigos <LinkPending />
          </Link>
        )}
      </nav>
    </div>
  );
}
