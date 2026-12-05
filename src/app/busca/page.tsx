import { Code, FileCode, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { DiffSkeleton } from "@/components/layout/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { repoHref } from "@/features/explorer/lib/paths";
import { searchableOwners, searchCode, type Owner } from "@/features/search/server/code-search";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function SearchPage({ searchParams }: PageProps<"/busca">) {
  await connection();
  const query = await searchParams;
  const terms = first(query.q).trim().slice(0, 200);
  const owners = searchableOwners();
  const owner = owners.find((o) => o.login === first(query.dono)) ?? owners[0];

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Code />} title="Busca de código" description="Procura na branch padrão dos repositórios de um dono" />
      <Form action="/busca" className="flex flex-wrap gap-2">
        <select name="dono" defaultValue={owner?.login} aria-label="Onde buscar" className="h-9 rounded-lg border bg-card px-2 text-sm">
          {owners.map((o) => (
            <option key={o.login}>{o.login}</option>
          ))}
        </select>
        <Input name="q" defaultValue={terms} required aria-label="O que buscar" placeholder="Nome de função, mensagem de erro, variável…" className="h-9 min-w-56 flex-1 bg-card" />
        <Button type="submit" className="h-9">
          <Search /> Buscar
        </Button>
      </Form>
      {terms && owner ? (
        <Suspense key={`${owner.login}:${terms}`} fallback={<DiffSkeleton files={4} />}>
          <Results terms={terms} owner={owner} />
        </Suspense>
      ) : (
        <EmptyState icon={<Search />} title={owner ? "Digite o que procurar" : "Adicione uma conta primeiro"} />
      )}
    </main>
  );
}

async function Results({ terms, owner }: { terms: string; owner: Owner }) {
  const result = await searchCode(terms, owner).catch((error: Error) => error);
  if (result instanceof Error) return <EmptyState icon={<Search />} title="A busca não deu certo" hint={result.message} />;
  if (result.matches.length === 0) return <EmptyState icon={<Search />} title="Nada encontrado" hint={`Nenhum arquivo em ${owner.login} com esse texto.`} />;

  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="text-sm text-muted-foreground">
        {result.total} resultado(s){result.total > result.matches.length ? `, mostrando ${result.matches.length}` : ""}
      </p>
      {result.matches.map((match) => (
        <article key={match.url} className="overflow-hidden rounded-xl border bg-card">
          <header className="flex items-center gap-2 px-4 py-2 text-sm">
            <FileCode className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 break-all">
              <span className="text-muted-foreground">{match.repository}/</span>
              {match.githubId ? (
                <Link href={repoHref(match.githubId, { path: match.path })} prefetch={false} className="font-medium hover:text-primary hover:underline">
                  {match.path}
                </Link>
              ) : (
                <span className="font-medium">{match.path}</span>
              )}
            </span>
            <a href={match.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
              GitHub
            </a>
          </header>
          {match.fragments.map((fragment, i) => (
            <pre key={i} className="overflow-x-auto border-t px-4 py-2 font-mono text-xs leading-5">
              {fragment}
            </pre>
          ))}
        </article>
      ))}
    </div>
  );
}
