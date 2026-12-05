"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { editorHref } from "@/features/explorer/lib/paths";

/** Como no GitHub: "." em qualquer tela do repositório abre o editor no mesmo lugar. */
export function EditorShortcut({ id }: { id: number }) {
  const router = useRouter();
  const query = useSearchParams();
  const href = editorHref(id, { ref: query.get("commit") ?? query.get("ref") ?? undefined, path: query.get("path") ?? undefined });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "." || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
      event.preventDefault();
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, href]);

  return null;
}
