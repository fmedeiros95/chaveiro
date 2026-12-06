import { Building2, Code, Search } from "lucide-react";
import Form from "next/form";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { DiffSkeleton } from "@/components/layout/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchSelect } from "@/components/ui/search-select";
import { Matches } from "@/features/search/components/matches";
import { searchableOwners, searchCode, type Owner } from "@/features/search/server/code-search";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await connection();
  const query = await searchParams;
  const terms = first(query.q).trim().slice(0, 200);
  const owners = searchableOwners();
  const owner = owners.find((o) => o.login === first(query.owner)) ?? owners[0];

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Code />} title="Busca de código" description="Procura na branch padrão dos repositórios de um dono" />
      <Form action="/search" className="flex flex-wrap gap-2">
        <SearchSelect
          key={owner?.login}
          name="owner"
          defaultValue={owner?.login}
          options={owners.map((o) => o.login)}
          label="Onde buscar"
          placeholder="Buscar dono…"
          noun="donos"
          icon={<Building2 className="size-3.5 shrink-0 text-muted-foreground" />}
        />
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
      <p className="text-sm text-muted-foreground">{result.total} resultado(s)</p>
      <Matches initial={{ items: result.matches, hasMore: result.hasMore }} owner={owner.login} terms={terms} />
    </div>
  );
}
