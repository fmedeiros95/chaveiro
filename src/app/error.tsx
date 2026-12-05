"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid max-w-md justify-items-start gap-3 px-4 py-24">
      <h1 className="text-2xl font-bold">Não consegui abrir o chaveiro</h1>
      <p className="text-muted-foreground">O motivo está no terminal onde o app está rodando.</p>
      <Button onClick={reset}>Tentar de novo</Button>
    </main>
  );
}
