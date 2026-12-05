import { Activity } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { LinkPending } from "@/components/layout/link-pending";
import { PageHeader } from "@/components/layout/page-header";
import { DataSkeleton } from "@/components/layout/skeleton";
import { ActivityView } from "@/features/activity/components/activity-view";
import { loadActivity } from "@/features/activity/server/activity";

const PERIODS = [
  { days: 1, label: "24 horas" },
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
];

export default async function ActivityPage({ searchParams }: PageProps<"/atividade">) {
  await connection();
  const query = await searchParams;
  const days = PERIODS.find((p) => String(p.days) === query.dias)?.days ?? 7;

  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Activity />} title="Atividade" description="Commits na branch padrão de todos os seus repositórios">
        <nav aria-label="Período" className="flex rounded-lg bg-muted p-0.5">
          {PERIODS.map((p) => (
            <Link
              key={p.days}
              href={`/atividade?dias=${p.days}`}
              aria-current={p.days === days ? "page" : undefined}
              className="flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground"
            >
              {p.label} <LinkPending />
            </Link>
          ))}
        </nav>
      </PageHeader>
      <Suspense key={days} fallback={<DataSkeleton cards={3} label="Juntando os commits" />}>
        <Results days={days} />
      </Suspense>
    </main>
  );
}

async function Results({ days }: { days: number }) {
  const { commits, skipped, failed } = await loadActivity(days);
  return (
    <>
      {(skipped > 0 || failed > 0) && (
        <p className="text-xs text-muted-foreground">
          {skipped > 0 && `${skipped} repositório(s) ativos ficaram de fora pelo limite. `}
          {failed > 0 && `${failed} não responderam.`}
        </p>
      )}
      <ActivityView commits={commits} />
    </>
  );
}
