import { formatDate } from "@/lib/format";
import type { Commit } from "../server/explorer";

export function CommitList({ commits }: { commits: Commit[] }) {
  if (commits.length === 0) {
    return <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Ainda não há commits.</p>;
  }
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {commits.map((commit) => (
        <li key={commit.sha} className="flex items-baseline gap-4 px-4 py-2.5 text-sm">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{commit.message}</p>
            <p className="text-xs text-muted-foreground">
              {commit.author} em {formatDate(commit.date)}
            </p>
          </div>
          <a
            href={commit.url}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-muted-foreground hover:text-primary hover:underline"
          >
            {commit.sha.slice(0, 7)}
          </a>
        </li>
      ))}
    </ul>
  );
}
