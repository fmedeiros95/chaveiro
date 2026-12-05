import Link from "next/link";
import { Fragment } from "react";
import { repoHref, toSegments } from "../lib/paths";
import { lastCommits, listLanguages, readContent, type LastCommits } from "../server/explorer";
import { FileList } from "./file-list";
import { FileView } from "./file-view";
import { LanguageBar } from "./language-bar";
import { Markdown } from "./markdown";

type Target = { accountId: number; owner: string; name: string };
type Props = { id: number; target: Target; branch: string; path: string; now: number };

/** Detalhes extras não podem derrubar a página: sem eles, a lista aparece igual. */
function optional<T>(work: Promise<T>): Promise<T | null> {
  return work.catch((error) => {
    console.error(error);
    return null;
  });
}

export async function FilesTab({ id, target, branch, path, now }: Props) {
  const content = await readContent(target, path, branch);
  const segments = toSegments(path);
  const clean = segments.join("/");
  const entries = content.kind === "dir" ? content.entries : [];
  const readme = entries.find((e) => e.type === "file" && /^readme(\.(md|markdown))?$/i.test(e.name));

  const [commits, languages, readmeContent] = await Promise.all([
    optional<LastCommits>(lastCommits(target, branch, clean, entries.map((e) => e.path))),
    content.kind === "dir" && !clean ? optional(listLanguages(target)) : null,
    readme ? readContent(target, readme.path, branch) : null,
  ]);

  return (
    <>
      {languages && <LanguageBar languages={languages} />}
      {segments.length > 0 && (
        <nav aria-label="Caminho" className="flex flex-wrap items-center gap-1 font-mono text-xs">
          <Link href={repoHref(id, { ref: branch })} className="text-primary hover:underline">
            {target.name}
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
          <FileList id={id} branch={branch} path={clean} entries={entries} commits={commits} now={now} />
          {readmeContent?.kind === "text" && (
            <section className="rounded-xl border bg-card p-6">
              <Markdown text={readmeContent.text} owner={target.owner} name={target.name} branch={branch} folder={clean} />
            </section>
          )}
        </>
      ) : (
        <FileView id={id} branch={branch} path={clean} content={content} commits={commits} now={now} />
      )}
    </>
  );
}
