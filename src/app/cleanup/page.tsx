import { Archive, GitFork, HardDrive, Hourglass, Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ListSkeleton } from "@/components/layout/skeleton";
import { RepoRows } from "@/features/cleanup/components/repo-rows";
import { classify } from "@/features/cleanup/lib/classify";
import { listClones } from "@/features/local/server/clones";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listRepositoryRecords } from "@/features/repositories/server/repository-store";

const panel = "overflow-hidden rounded-xl border bg-card";

function Group({ icon, title, hint, count, children }: { icon: React.ReactNode; title: string; hint: string; count: number; children: React.ReactNode }) {
  return (
    <details className={panel}>
      <summary className="flex cursor-pointer items-center gap-3 px-4 py-3">
        <span className="text-primary [&_svg]:size-5">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block text-xs text-muted-foreground">{hint}</span>
        </span>
        <span className="text-2xl font-semibold tabular-nums">{count}</span>
      </summary>
      {count > 0 && <ul className="max-h-96 divide-y overflow-y-auto border-t">{children}</ul>}
    </details>
  );
}

export default async function CleanupPage() {
  await connection();
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();
  const { forks, stale, archived } = classify(mergeByRepository(listRepositoryRecords()), now);

  return (
    <main className="mx-auto grid w-full max-w-4xl grid-cols-1 content-start gap-3 px-4 py-6">
      <PageHeader icon={<Sparkles />} title="Faxina" description="Só aponta o que revisar. Nada é apagado por aqui." />
      <Suspense fallback={<ListSkeleton rows={2} label="Olhando seus clones" />}>
        <UnsentWork />
      </Suspense>
      <Group icon={<Hourglass />} title="Parados há mais de um ano" hint="Que você administra; candidatos a arquivar" count={stale.length}>
        <RepoRows repositories={stale} now={now} />
      </Group>
      <Group icon={<GitFork />} title="Forks esquecidos" hint="Sem push há mais de seis meses" count={forks.length}>
        <RepoRows repositories={forks} now={now} />
      </Group>
      <Group icon={<Archive />} title="Já arquivados" hint="Continuam na sua lista" count={archived.length}>
        <RepoRows repositories={archived} now={now} />
      </Group>
    </main>
  );
}

async function UnsentWork() {
  const clones = (await listClones()).filter((c) => c.changes > 0 || c.ahead > 0);
  return (
    <Group icon={<HardDrive />} title="Trabalho só na sua máquina" hint="Clones com alterações ou commits não enviados" count={clones.length}>
      {clones.map((clone) => (
        <li key={clone.path} className="flex items-center gap-3 px-4 py-2 text-sm">
          <Link href="/clones" className="min-w-0 flex-1 truncate font-mono text-xs hover:text-primary hover:underline">
            {clone.folder}
          </Link>
          <span className="text-xs text-amber-500">
            {[clone.changes && `${clone.changes} alterado(s)`, clone.ahead && `${clone.ahead} para enviar`].filter(Boolean).join(", ")}
          </span>
        </li>
      ))}
    </Group>
  );
}
