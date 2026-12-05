"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label = "Copiar" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <Button variant="outline" size="sm" onClick={copy}>
      {state === "done" ? <Check /> : <Copy />}
      <span aria-live="polite">
        {state === "done" ? "Copiado" : state === "failed" ? "Não copiou, selecione o texto" : label}
      </span>
    </Button>
  );
}
