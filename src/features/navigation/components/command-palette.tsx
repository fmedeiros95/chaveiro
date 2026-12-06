"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { repoHref, repoFromFullName } from "@/features/explorer/lib/paths";
import { searchRepositories, type PaletteRepository } from "../lib-search";

export const OPEN_PALETTE_EVENT = "chaveiro:palette";

export function CommandPalette({ repositories }: { repositories: PaletteRepository[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = searchRepositories(repositories, query);

  useEffect(() => {
    const show = () => {
      setQuery("");
      setIndex(0);
      setOpen(true);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, []);

  const go = (repo?: PaletteRepository) => {
    if (!repo) return;
    setOpen(false);
    router.push(repoHref(repoFromFullName(repo.fullName)));
  };

  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step && results.length) {
      event.preventDefault();
      setIndex((index + step + results.length) % results.length);
    }
    if (event.key === "Enter") go(results[index]);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-24 translate-y-0 grid-cols-1 gap-0 p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="sr-only">Ir para um repositório</DialogTitle>
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls="palette-results"
          aria-activedescendant={results[index] ? `palette-${results[index].id}` : undefined}
          aria-label="Nome do repositório"
          placeholder="Ir para um repositório…"
          className="w-full border-b bg-transparent px-4 py-3 text-sm outline-none"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <ul id="palette-results" role="listbox" className="max-h-[50dvh] overflow-y-auto p-1">
          {results.map((repo, i) => (
            <li
              key={repo.id}
              id={`palette-${repo.id}`}
              role="option"
              aria-selected={i === index}
              onMouseMove={() => setIndex(i)}
              onClick={() => go(repo)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm aria-selected:bg-primary/12"
            >
              <span className="min-w-0 flex-1 truncate">{repo.fullName}</span>
              {repo.favorite && <Star className="size-3.5 text-amber-500" fill="currentColor" aria-label="favorito" />}
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">Nenhum repositório com esse nome.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
