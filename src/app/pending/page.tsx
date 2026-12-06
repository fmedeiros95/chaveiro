import { connection } from "next/server";
import { Freshness } from "@/components/layout/freshness";
import { repoHref, repoFromFullName } from "@/features/explorer/lib/paths";
import { refreshInboxAction } from "@/features/inbox/actions";
import { InboxView } from "@/features/inbox/components/inbox-view";
import { loadInbox } from "@/features/inbox/server/inbox";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";

export default async function InboxPage() {
  await connection();
  const { value, savedAt, refreshing } = await loadInbox();
  const { sections, errors } = value;
  const ids = new Map(listRepositoryRecords().map((r) => [`${r.owner}/${r.name}`.toLowerCase(), r.githubId]));
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();

  const linked = sections.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      const id = ids.get(item.repository.toLowerCase());
      const link = section.key === "issues" ? { tab: "issues" as const, issue: item.number } : { tab: "prs" as const, pull: item.number };
      return { ...item, href: id ? repoHref(repoFromFullName(item.repository), link) : null };
    }),
  }));

  return (
    <InboxView sections={linked} errors={errors} now={now}>
      <Freshness savedAt={savedAt} refreshing={refreshing} now={now} action={refreshInboxAction} />
    </InboxView>
  );
}
