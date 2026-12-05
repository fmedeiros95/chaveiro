"use client";

import { Tip } from "@/components/ui/tip";
import { Star } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setFavoriteAction } from "../actions";

export function FavoriteButton({ githubId, favorite, name }: { githubId: number; favorite: boolean; name: string }) {
  const [optimistic, setOptimistic] = useOptimistic(favorite);
  const [, startTransition] = useTransition();
  return (
    <Tip label={optimistic ? "Tirar dos favoritos" : "Favoritar: aparece primeiro no Ctrl K"}>
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={`Favoritar ${name}`}
      className="shrink-0 rounded p-1 text-muted-foreground/50 hover:text-amber-500 aria-pressed:text-amber-500"
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          await setFavoriteAction(githubId, !optimistic);
        })
      }
    >
      <Star className="size-3.5" fill={optimistic ? "currentColor" : "none"} />
    </button>
    </Tip>
  );
}
