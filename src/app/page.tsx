import { CircleX, Rss } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { Freshness } from "@/components/layout/freshness";
import { LinkPending } from "@/components/layout/link-pending";
import { PageHeader } from "@/components/layout/page-header";
import { Bone, DataSkeleton } from "@/components/layout/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { listAccounts } from "@/features/accounts/server/account-store";
import { repoHref } from "@/features/explorer/lib/paths";
import { ContributionCalendar } from "@/features/feed/components/contribution-calendar";
import { DailyCharts } from "@/features/feed/components/daily-charts";
import { FeedList } from "@/features/feed/components/feed-list";
import { refreshFeedAction } from "@/features/feed/actions";
import { dailyTotals } from "@/features/feed/lib/feed";
import { loadCalendars, loadFeed } from "@/features/feed/server/load-feed";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";

const PERIODS = [
  { days: 7, label: "7 dias" },
  { days: 14, label: "14 dias" },
  { days: 30, label: "30 dias" },
];

export default async function HomePage({ searchParams }: PageProps<"/">) {
  await connection();
  const query = await searchParams;
  const days = PERIODS.find((p) => String(p.days) === query.dias)?.days ?? 14;
  const logins = listAccounts().map((a) => a.login);

  if (logins.length === 0) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-24">
        <EmptyState icon={<Rss />} title="Seu feed começa com uma conta" hint="Adicione uma conta do GitHub para ver o que anda acontecendo.">
          <Link href="/repos" className={buttonVariants()}>
            Adicionar conta
          </Link>
        </EmptyState>
      </main>
    );
  }

  const broken = mergeByRepository(listRepositoryRecords()).filter((r) => r.ciState === "failure");

  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Rss />} title="Início" description="O que andou acontecendo nos seus repositórios">
        <nav aria-label="Período" className="flex rounded-lg bg-muted p-0.5">
          {PERIODS.map((p) => (
            <Link
              key={p.days}
              href={`/?dias=${p.days}`}
              aria-current={p.days === days ? "page" : undefined}
              className="flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground"
            >
              {p.label} <LinkPending />
            </Link>
          ))}
        </nav>
      </PageHeader>
      {broken.length > 0 && (
        <details className="rounded-xl border border-destructive/40 bg-destructive/5">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm">
            <CircleX className="size-4 text-destructive" /> {broken.length} repositório(s) com CI quebrado
          </summary>
          <ul className="flex flex-wrap gap-2 px-4 pb-3">
            {broken.map((r) => (
              <li key={r.githubId}>
                <Link href={repoHref(r.githubId, { tab: "actions" })} prefetch={false} className="rounded-md bg-muted px-2 py-1 font-mono text-xs hover:text-primary">
                  {r.owner}/{r.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Suspense fallback={<Bone className="h-48 rounded-xl" />}>
        <Calendar />
      </Suspense>
      <Suspense key={days} fallback={<DataSkeleton cards={2} label="Montando o feed" />}>
        <Activity days={days} logins={logins} />
      </Suspense>
    </main>
  );
}

async function Calendar() {
  // Se vier velho, o aviso do feed logo abaixo recarrega a página, calendário junto.
  return <ContributionCalendar calendars={(await loadCalendars()).value} />;
}

async function Activity({ days, logins }: { days: number; logins: string[] }) {
  const { value: feed, savedAt, refreshing } = await loadFeed(days);
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();
  return (
    <>
      <div className="flex justify-end">
        <Freshness savedAt={savedAt} refreshing={refreshing} now={now} action={refreshFeedAction.bind(null, days)} />
      </div>
      <DailyCharts days={dailyTotals(feed.items, days, now)} />
      <FeedList items={feed.items} logins={logins} now={now} />
      <p className="text-xs text-muted-foreground">
        Commits da branch padrão.
        {feed.skipped > 0 && ` ${feed.skipped} repositório(s) menos recentes ficaram de fora.`}
        {feed.failed > 0 && ` ${feed.failed} não responderam.`}
      </p>
    </>
  );
}
