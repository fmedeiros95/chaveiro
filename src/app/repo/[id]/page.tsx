import { ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { buttonVariants } from "@/components/ui/button";
import { listAccounts } from "@/features/accounts/server/account-store";
import { CloneDialog } from "@/features/clone/components/clone-dialog";
import { CopyButton } from "@/features/clone/components/copy-button";
import { BranchSelect } from "@/features/explorer/components/branch-select";
import { CodeView } from "@/features/explorer/components/code-view";
import { CommitList } from "@/features/explorer/components/commit-list";
import { FileList } from "@/features/explorer/components/file-list";
import { Markdown } from "@/features/explorer/components/markdown";
import { repoHref, toSegments } from "@/features/explorer/lib/paths";
import { defaultBranch, listBranches, listCommits, readContent } from "@/features/explorer/server/explorer";
import { BackToList } from "@/features/repositories/components/back-to-list";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { formatSize } from "@/lib/format";
import { GitHubError } from "@/server/github/client";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function RepositoryPage({ params, searchParams }: PageProps<"/repo/[id]">) {
  const id = Number((await params).id);
  // Dono e nome vêm do banco, nunca da URL.
  const records = Number.isSafeInteger(id) ? findRepositoryRecords(id) : [];
  if (records.length === 0) notFound();

  const repo = records[0];
  const target = { accountId: repo.accountId, owner: repo.owner, name: repo.name };
  const accounts = listAccounts().filter((a) => records.some((r) => r.accountId === a.id));

  const query = await searchParams;
  const path = first(query.path) ?? "";
  const tab = first(query.aba) === "commits" ? "commits" : undefined;

  const tabClass = "border-b-2 border-transparent px-1 pb-2 text-sm text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground";

  return (
    <main className="mx-auto grid w-full max-w-5xl content-start gap-4 px-4 py-6">
      <BackToList />
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight break-all">
            <span>
              <span className="font-normal text-muted-foreground">{repo.owner}/</span>
              {repo.name}
            </span>
            {repo.private && <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="privado" />}
          </h1>
          {repo.description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{repo.description}</p>}
        </div>
        <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ExternalLink /> Abrir no GitHub
        </a>
        <CloneDialog githubId={id} owner={repo.owner} name={repo.name} accounts={accounts} />
      </header>
      {await body()}
    </main>
  );

  async function body() {
    try {
      toSegments(path);
      const [branch, branches] = await Promise.all([
        first(query.ref) ?? defaultBranch(target),
        listBranches(target),
      ]);
      return (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b">
            <nav className="flex gap-4" aria-label="Seções do repositório">
              <Link href={repoHref(id, { ref: branch })} aria-current={tab ? undefined : "page"} className={tabClass}>
                Arquivos
              </Link>
              <Link href={repoHref(id, { ref: branch, tab: "commits" })} aria-current={tab ? "page" : undefined} className={tabClass}>
                Commits
              </Link>
            </nav>
            <div className="pb-2">
              <BranchSelect id={id} branches={branches} current={branch} tab={tab} />
            </div>
          </div>
          {tab ? <CommitList commits={await listCommits(target, branch)} /> : await files(branch)}
        </>
      );
    } catch (error) {
      if (!(error instanceof GitHubError) && !(error instanceof Error && error.message === "Caminho inválido.")) throw error;
      return (
        <p role="alert" className="rounded-xl border bg-card p-6 text-sm">
          {error.message}
        </p>
      );
    }
  }

  async function files(branch: string) {
    const content = await readContent(target, path, branch);
    const segments = toSegments(path);

    const readme =
      content.kind === "dir" ? content.entries.find((e) => e.type === "file" && /^readme(\.(md|markdown))?$/i.test(e.name)) : undefined;
    const readmeContent = readme ? await readContent(target, readme.path, branch) : undefined;

    return (
      <>
        {segments.length > 0 && (
          <nav aria-label="Caminho" className="flex flex-wrap items-center gap-1 font-mono text-xs">
            <Link href={repoHref(id, { ref: branch })} className="text-primary hover:underline">
              {repo.name}
            </Link>
            {segments.map((segment, index) => (
              <Fragment key={index}>
                <span className="text-muted-foreground">/</span>
                <Link href={repoHref(id, { ref: branch, path: segments.slice(0, index + 1).join("/") })} className="hover:underline">
                  {segment}
                </Link>
              </Fragment>
            ))}
          </nav>
        )}
        {content.kind === "dir" ? (
          <>
            <FileList id={id} branch={branch} path={path} entries={content.entries} />
            {readme && readmeContent?.kind === "text" && (
              <section className="rounded-xl border bg-card p-6">
                <Markdown text={readmeContent.text} owner={repo.owner} name={repo.name} branch={branch} folder={path} />
              </section>
            )}
          </>
        ) : (
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between gap-3 border-b px-4 py-2 text-xs text-muted-foreground">
              <span>{formatSize(content.size)}</span>
              {content.kind === "text" && <CopyButton text={content.text} label="Copiar conteúdo" />}
            </div>
            {content.kind === "text" && <CodeView text={content.text} filename={segments.at(-1) ?? ""} />}
            {content.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={content.src} alt={segments.at(-1) ?? ""} className="mx-auto max-w-full p-6" />
            )}
            {content.kind === "unsupported" && <p className="p-6 text-sm">{content.reason} Abra pelo GitHub.</p>}
          </section>
        )}
      </>
    );
  }
}
