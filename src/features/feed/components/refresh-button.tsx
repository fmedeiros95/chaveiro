"use client";

import { RefreshCw } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { refreshFeedAction } from "../actions";

export function RefreshButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(refreshFeedAction)}>
      <RefreshCw className={pending ? "animate-spin" : ""} /> Atualizar
    </Button>
  );
}
