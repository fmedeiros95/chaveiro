import { connection } from "next/server";
import { repoHref } from "@/features/explorer/lib/paths";
import { InboxView } from "@/features/inbox/components/inbox-view";
import { loadInbox } from "@/features/inbox/server/inbox";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";

export default async function InboxPage() {
  await connection();
  const { sections, errors } = await loadInbox();
  const ids = new Map(listRepositoryRecords().map((r) => [`${r.owner}/${r.name}`.toLowerCase(), r.githubId]));
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  // Issues continuam abrindo no GitHub: o app só tem tela de pull request.
  const linked = sections.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      const id = section.key === "issues" ? undefined : ids.get(item.repository.toLowerCase());
      return { ...item, href: id ? repoHref(id, { tab: "prs", pull: item.number }) : null };
    }),
  }));

  return <InboxView sections={linked} errors={errors} now={now} />;
}
