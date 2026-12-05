"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 5 * 60_000;

/** Traz para a tela o que a sincronização automática gravou, sem recarregar. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      // Só a lista: as outras telas consultam o GitHub a cada atualização.
      if (document.visibilityState !== "visible" || window.location.pathname !== "/repos") return;
      if (Date.now() - last < EVERY_MS) return;
      last = Date.now();
      router.refresh();
    };
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
