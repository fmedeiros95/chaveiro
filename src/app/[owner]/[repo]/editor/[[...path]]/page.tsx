import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Workbench } from "@/features/editor/components/workbench";
import { readSnapshot } from "@/features/editor/server/editor";
import { toSegments } from "@/features/explorer/lib/paths";
import { defaultBranch, listBranches } from "@/features/explorer/server/explorer";
import { actingAccounts } from "@/features/interact/server/accounts";
import { findRepositoryRecordsByName } from "@/features/repositories/server/repository-store";
import { codeTheme } from "@/features/settings/server/settings-store";
import { GitHubError } from "@/server/github/client";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function repository(owner: string, name: string) {
  // A URL só diz qual registro: dono e nome exibidos vêm do banco.
  const repo = findRepositoryRecordsByName(owner, name)[0];
  return repo && { id: repo.githubId, repo, target: { accountId: repo.accountId, owner: repo.owner, name: repo.name } };
}

export async function generateMetadata({ params }: PageProps<"/[owner]/[repo]/editor/[[...path]]">): Promise<Metadata> {
  const { owner, repo } = await params;
  const found = repository(owner, repo);
  return { title: found ? `${found.repo.owner}/${found.repo.name} · Editor · Chaveiro` : "Chaveiro" };
}

export default async function EditorPage({ params, searchParams }: PageProps<"/[owner]/[repo]/editor/[[...path]]">) {
  const { owner, repo: name, path: segments = [] } = await params;
  const found = repository(owner, name);
  if (!found) notFound();
  const { id, repo, target } = found;
  const query = await searchParams;
  const path = segments.join("/");

  let data;
  try {
    toSegments(path);
    const ref = first(query.ref) ?? (await defaultBranch(target));
    const [snapshot, branches] = await Promise.all([readSnapshot(target, ref), listBranches(target)]);
    data = { ref, snapshot, branches };
  } catch (error) {
    if (!(error instanceof GitHubError) && !(error instanceof Error && error.message === "Caminho inválido.")) throw error;
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        <p role="alert" className="rounded-xl border bg-card p-6 text-sm">
          {error.message}
        </p>
      </main>
    );
  }
  const { ref, snapshot, branches } = data;
  const accounts = repo.archived ? [] : actingAccounts(id).filter((a) => a.canWrite);
  return (
    <Workbench
      // Outra branch é outro ponto de partida: o estado recomeça.
      key={ref}
      id={id}
      owner={repo.owner}
      name={repo.name}
      gitRef={ref}
      isBranch={branches.includes(ref)}
      branches={branches}
      snapshot={snapshot}
      initialPath={toSegments(path).join("/")}
      accounts={accounts}
      initialTheme={codeTheme()}
    />
  );
}
