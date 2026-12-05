"use client";

import { LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export type Page<T> = { items: T[]; hasMore: boolean };

/** Carrega mais quando este rodapé aparece. O botão serve de reserva e para teclado. */
export function LoadMore({ onLoad, loading, error, auto = true }: { onLoad: () => void; loading?: boolean; error?: string | null; auto?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    // Com erro, não insiste sozinho: espera o clique.
    if (!auto || loading || error || !node) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onLoad(), { rootMargin: "300px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [auto, loading, error, onLoad]);

  return (
    <div ref={ref} className="grid justify-items-center gap-2 py-2">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button variant="ghost" size="sm" disabled={loading} onClick={onLoad}>
        {loading && <LoaderCircle className="animate-spin" />}
        {loading ? "Carregando…" : error ? "Tentar de novo" : "Carregar mais"}
      </Button>
    </div>
  );
}

/** Para listas que já estão no navegador: desenha aos poucos. */
export function useReveal<T>(items: T[], step = 40) {
  const [count, setCount] = useState(step);
  const more = useCallback(() => setCount((c) => c + step), [step]);
  return { shown: items.slice(0, count), hasMore: count < items.length, more };
}

/** Para listas que vêm do GitHub página por página. */
export function useRemotePages<T>(initial: Page<T>, load: (page: number) => Promise<Page<T>>) {
  const [state, setState] = useState({ items: initial.items, hasMore: initial.hasMore, page: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const more = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const next = await load(state.page + 1);
      setState((s) => ({ items: [...s.items, ...next.items], hasMore: next.hasMore, page: s.page + 1 }));
    } catch {
      setError("Não consegui carregar mais itens.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [load, state.page]);

  return { ...state, loading, error, more };
}
