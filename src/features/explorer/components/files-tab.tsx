import { SquareCode } from "lucide-react";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Bone } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { editorHref, repoHref, toSegments, type RepoName } from "../lib/paths";
import { lastCommits, listLanguages, readContent, type Entry, type LastCommits } from "../server/explorer";
import { FileList } from "./file-list";
import { FileView } from "./file-view";
import { LanguageBar } from "./language-bar";
import { Markdown } from "./markdown";

type Target = { accountId: number; owner: string; name: string };
type Props = { id: number; repoName: RepoName; target: Target; branch: string; path: string; now: number };

/** Detalhes extras não podem derrubar a página: sem eles, a lista aparece igual. */
function optional<T>(work: Promise<T>): Promise<T | null> {
  return work.catch((error) => {
    console.error(error);
    return null;
  });
}

type Pending = Promise<LastCommits | null>;

async function Languages({ data }: { data: Promise<Record<string, number> | null> }) {
  const languages = await data;
  return languages && <LanguageBar languages={languages} />;
}

async function ListWithCommits({ data, ...props }: { id: number; repoName: RepoName; branch: string; path: string; entries: Entry[]; now: number; data: Pending }) {
  return <FileList {...props} commits={await data} />;
}

async function ViewWithCommit({ data, ...props }: Omit<React.ComponentProps<typeof FileView>, "commits"> & { data: Pending }) {
  return <FileView {...props} commits={await data} />;
}

export async function FilesTab({ id, repoName, target, branch, path, now }: Props) {
  const content = await readContent(target, path, branch);
  const segments = toSegments(path);
  const clean = segments.join("/");
  const entries = content.kind === "dir" ? content.entries : [];
  const readme = entries.find((e) => e.type === "file" && /^readme(\.(md|markdown))?$/i.test(e.name));

  // Não são esperados aqui: cada um aparece quando chegar.
  const commits = optional<LastCommits>(lastCommits(target, branch, clean, entries.map((e) => e.path)));
  const languages = content.kind === "dir" && !clean ? optional(listLanguages(target)) : null;
  const readmeContent = readme ? await readContent(target, readme.path, branch) : null;
  const list = { id, repoName, branch, path: clean, entries, now };

  return (
    <>
      {languages && (
        <Suspense fallback={<Bone className="h-1.5 w-full rounded-full" />}>
          <Languages data={languages} />
        </Suspense>
      )}
      <div className="flex items-center gap-3">
        {segments.length > 0 ? (
          <nav aria-label="Caminho" className="flex flex-wrap items-center gap-1 font-mono text-xs">
            <Link href={repoHref(repoName, { ref: branch })} className="text-primary hover:underline">
              {target.name}
            </Link>
            {segments.map((segment, index) => (
              <Fragment key={index}>
                <span className="text-muted-foreground">/</span>
                <Link href={repoHref(repoName, { ref: branch, path: segments.slice(0, index + 1).join("/") })} className="hover:underline">
                  {segment}
                </Link>
              </Fragment>
            ))}
          </nav>
        ) : (
          <span className="flex-1" />
        )}
        <Link
          href={editorHref(repoName, { ref: branch, path: clean || undefined })}
          prefetch={false}
          title='Abrir no editor (tecla ".")'
          className={`ml-auto ${buttonVariants({ variant: "outline", size: "sm" })}`}
        >
          <SquareCode /> Editor
          <kbd className="rounded border bg-muted px-1 font-mono text-[10px] text-muted-foreground">.</kbd>
        </Link>
      </div>
      {content.kind === "dir" ? (
        <>
          <Suspense key={`${branch}:${clean}`} fallback={<FileList {...list} commits={null} loading />}>
            <ListWithCommits {...list} data={commits} />
          </Suspense>
          {readmeContent?.kind === "text" && (
            <section className="rounded-xl border bg-card p-6">
              <Markdown text={readmeContent.text} owner={target.owner} name={target.name} branch={branch} folder={clean} />
            </section>
          )}
        </>
      ) : (
        <Suspense key={`${branch}:${clean}`} fallback={<FileView repoName={repoName} branch={branch} path={clean} content={content} commits={null} now={now} />}>
          <ViewWithCommit repoName={repoName} branch={branch} path={clean} content={content} data={commits} now={now} />
        </Suspense>
      )}
    </>
  );
}
