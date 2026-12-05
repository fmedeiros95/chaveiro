import { FolderGit2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { DataSkeleton } from "@/components/layout/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-4 px-4 py-6">
      <PageHeader icon={<FolderGit2 />} title="Meus clones" description="Os repositórios git que estão na sua máquina" />
      <DataSkeleton cards={4} label="Olhando a pasta de projetos" />
    </main>
  );
}
