"use client";

import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";

/** Aviso discreto no próprio link clicado, enquanto a tela atual continua no lugar. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <LoaderCircle className="size-3.5 shrink-0 animate-spin text-primary" aria-label="Carregando" /> : null;
}
