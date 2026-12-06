import { BadgeCheck, ExternalLink, FileDiff } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/features/clone/components/copy-button";
import { formatDate, timeAgo } from "@/lib/format";
import { parsePatch, repoHref, type RepoName } from "../lib/paths";
import type { ChangedFile, CommitDetail } from "../server/explorer";
import { Avatar } from "@/components/ui/avatar";
import { panel } from "./panel";

const STATUS: Record<string, string> = { added: "novo", removed: "removido", renamed: "renomeado", copied: "copiado" };
const MAX_OPEN = 15;
const MAX_LINES = 600;
const LINE = {
  add: "bg-emerald-500/12",
  del: "bg-red-500/12",
  hunk: "bg-primary/10 text-muted-foreground",
  context: "",
};

export function CommitView({ repoName, commit, now }: { repoName: RepoName; commit: CommitDetail; now: number }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <section className={`${panel} grid gap-3 p-4`}>
        <h2 className="text-lg font-semibold break-words">{commit.message}</h2>
        {commit.body && <pre className="font-mono text-xs whitespace-pre-wrap break-words text-muted-foreground">{commit.body}</pre>}
        <div className="flex flex-wrap items-center gap-3 border-t pt-3 text-sm">
          <Avatar login={commit.login} name={commit.author} />
          <span>
            <span className="font-medium">{commit.author}</span>{" "}
            <span className="text-muted-foreground">
              em {formatDate(commit.date)} ({timeAgo(commit.date, now)})
            </span>
          </span>
          {commit.verified && (
            <span className="flex items-center gap-1 text-xs text-emerald-500">
              <BadgeCheck className="size-3.5" /> assinado
            </span>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {commit.parents.map((parent) => (
              <Link key={parent} href={repoHref(repoName, { commit: parent })} prefetch={false} className="font-mono text-xs text-primary hover:underline">
                pai {parent.slice(0, 7)}
              </Link>
            ))}
            <CopyButton text={commit.sha} label={commit.sha.slice(0, 7)} />
            <Link href={repoHref(repoName, { ref: commit.sha })} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Ver arquivos
            </Link>
            <a href={commit.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Abrir commit no GitHub">
              <ExternalLink />
            </a>
          </span>
        </div>
      </section>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileDiff className="size-4" />
        {commit.files.length} arquivo(s)
        <span className="text-emerald-500">+{commit.additions}</span>
        <span className="text-destructive">-{commit.deletions}</span>
      </p>
      {commit.files.map((file, index) => (
        <FileChange key={file.filename} file={file} open={index < MAX_OPEN} />
      ))}
    </div>
  );
}

export function FileChange({ file, open }: { file: ChangedFile; open: boolean }) {
  const lines = file.patch ? parsePatch(file.patch) : [];
  return (
    <details open={open && lines.length <= MAX_LINES} className={panel}>
      <summary className="flex cursor-pointer items-center gap-3 px-4 py-2 text-xs">
        <span className="min-w-0 flex-1 font-mono break-all">
          {file.previous && <span className="text-muted-foreground">{file.previous} → </span>}
          {file.filename}
        </span>
        {STATUS[file.status] && <span className="rounded border px-1 text-muted-foreground">{STATUS[file.status]}</span>}
        <span className="text-emerald-500">+{file.additions}</span>
        <span className="text-destructive">-{file.deletions}</span>
      </summary>
      {lines.length > 0 ? (
        <div className="overflow-x-auto border-t font-mono text-xs leading-5">
          <div className="w-max min-w-full">
            {lines.map((line, i) => (
              <div key={i} className={`px-4 whitespace-pre ${LINE[line.kind]}`}>
                {line.text || " "}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">Sem diff para mostrar (arquivo binário ou grande demais).</p>
      )}
    </details>
  );
}
