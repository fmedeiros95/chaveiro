"use client";

import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-24">
      <EmptyState icon={<TriangleAlert />} title="Algo quebrou nesta tela" hint="O motivo está no terminal onde o app está rodando.">
        <Button onClick={reset}>Tentar de novo</Button>
      </EmptyState>
    </main>
  );
}
