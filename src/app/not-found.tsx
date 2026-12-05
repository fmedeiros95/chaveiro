import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/layout/empty-state";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-24">
      <EmptyState icon={<SearchX />} title="Não encontrei isso" hint="O repositório pode ter saído da lista depois de uma sincronização.">
        <Link href="/repos" className={buttonVariants()}>
          Ver repositórios
        </Link>
      </EmptyState>
    </main>
  );
}
