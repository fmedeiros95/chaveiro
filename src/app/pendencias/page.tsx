import { connection } from "next/server";
import Link from "next/link";
import { repoHref } from "@/features/explorer/lib/paths";
import { loadInbox, type Item } from "@/features/inbox/server/inbox";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { timeAgo } from "@/lib/format";

const className = "text-sm font-medium hover:text-primary hover:underline";

function ItemLink({ url, title, href }: { url: string; title: string; href: string | null }) {
  return href ? (
    <Link href={href} prefetch={false} className={className}>
      {title}
    </Link>
  ) : (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      {title}
    </a>
  );
}

export default async function InboxPage() {
  await connection();
  const { sections, errors } = await loadInbox();
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  const ids = new Map(listRepositoryRecords().map((r) => [`${r.owner}/${r.name}`.toLowerCase(), r.githubId]));
  // Issues continuam abrindo no GitHub: o app só tem tela de pull request.
  const internal = (item: Item, section: string) => {
    const id = ids.get(item.repository.toLowerCase());
    return id && section !== "issues" ? repoHref(id, { tab: "prs", pull: item.number }) : null;
  };

  return (
    <main className="mx-auto grid w-full max-w-5xl content-start gap-6 px-4 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">Pendências</h1>
      {errors.map((error) => (
        <p key={error} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ))}
      {sections.map((section) => (
        <section key={section.key}>
          <h2 className="mb-2 text-sm font-semibold">
            {section.title} <span className="font-normal text-muted-foreground">{section.total}</span>
          </h2>
          {section.items.length === 0 ? (
            <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nada por aqui.</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {section.items.map((item) => (
                <li key={item.url} className="px-4 py-2.5">
                  <ItemLink url={item.url} title={item.title} href={internal(item, section.key)} />
                  {item.draft && <span className="ml-2 rounded border px-1 text-[0.6875rem] text-muted-foreground">rascunho</span>}
                  <p className="text-xs text-muted-foreground">
                    {item.repository} #{item.number}, de {item.author}, atualizado {timeAgo(item.updatedAt, now)}. Conta:{" "}
                    {item.accounts.join(" e ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
