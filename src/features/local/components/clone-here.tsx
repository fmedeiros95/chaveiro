"use client";

import { Download } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cloneAction } from "../actions";

/** Clona direto na pasta de projetos, sem copiar comando. */
export function CloneHere({ githubId, accountId }: { githubId: number; accountId: number }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-1.5">
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setMessage(null);
            const result = await cloneAction(githubId, accountId);
            setMessage(
              result.ok ? { ok: true, text: `Clonado em ${result.destination}` } : { ok: false, text: result.error },
            );
          })
        }
      >
        <Download /> {pending ? "Clonando…" : "Clonar na minha máquina"}
      </Button>
      {message && (
        <p role="status" className={`text-xs break-all ${message.ok ? "text-muted-foreground" : "text-destructive"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
