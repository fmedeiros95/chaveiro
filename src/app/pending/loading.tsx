import { Inbox } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { DataSkeleton } from "@/components/layout/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<Inbox />} title="Pendências" description="Buscando no GitHub o que está aberto" />
      <DataSkeleton cards={3} label="Buscando pendências" />
    </main>
  );
}
