"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { editorHref, parseRepoSegments, type RepoName } from "@/features/explorer/lib/paths";

const decode = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** Como no GitHub: "." em qualquer tela do repositório abre o editor no mesmo lugar. */
export function EditorShortcut({ repo }: { repo: RepoName }) {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams();
  const route = parseRepoSegments(pathname.split("/").slice(3).map(decode));
  const href = editorHref(repo, {
    ref: route?.view === "commit" ? route.sha : (query.get("ref") ?? undefined),
    path: route?.view === "files" ? route.path : (query.get("path") ?? undefined),
  });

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
