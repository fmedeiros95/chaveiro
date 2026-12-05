"use client";

import { Star } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setFavoriteAction } from "../actions";

export function FavoriteButton({ githubId, favorite, name }: { githubId: number; favorite: boolean; name: string }) {
  const [optimistic, setOptimistic] = useOptimistic(favorite);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={`Favoritar ${name}`}
      title={optimistic ? "Tirar dos favoritos" : "Favoritar"}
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
  );
}
