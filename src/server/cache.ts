import "server-only";
import { db } from "./db";

/**
 * Resultados caros ficam no banco. Quem pede recebe o que estiver salvo na hora;
 * se estiver velho, a busca nova roda por trás.
 */
export type Cached<T> = { value: T; savedAt: number; refreshing: boolean };

const RETRY_AFTER_MS = 60_000;

type State = { running: Map<string, Promise<unknown>>; failedAt: Map<string, number>; generation: number };
const store = globalThis as typeof globalThis & { chaveiroSwr?: State };
const state = () => (store.chaveiroSwr ??= { running: new Map(), failedAt: new Map(), generation: 0 });

function read<T>(key: string): { value: T; savedAt: number } | null {
  const row = db().prepare("SELECT value, saved_at AS savedAt FROM cache WHERE key = ?").get(key);
  return row ? { value: JSON.parse(row.value as string) as T, savedAt: row.savedAt as number } : null;
}

/** Busca e salva. Pedidos simultâneos da mesma chave dividem a mesma busca. */
export function refresh<T>(key: string, work: () => Promise<T>, now = Date.now()): Promise<T> {
  const { running, failedAt, generation } = state();
  const current = running.get(key);
  if (current) return current as Promise<T>;

  const promise = work()
    .then((value) => {
      // Se o cache foi apagado no meio (conta removida), o resultado não volta.
      if (state().generation === generation) {
        db()
          .prepare("INSERT INTO cache VALUES (?, ?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, saved_at = excluded.saved_at")
          .run(key, JSON.stringify(value), now);
        failedAt.delete(key);
      }
      return value;
    })
    .catch((error) => {
      failedAt.set(key, now);
      throw error;
    })
    .finally(() => {
      if (running.get(key) === promise) running.delete(key);
    });
  running.set(key, promise);
  return promise;
}

export async function swr<T>(key: string, maxAgeMs: number, work: () => Promise<T>, now = Date.now()): Promise<Cached<T>> {
  const saved = read<T>(key);
  if (!saved) return { value: await refresh(key, work, now), savedAt: now, refreshing: false };

  const stale = now - saved.savedAt > maxAgeMs;
  const failedRecently = now - (state().failedAt.get(key) ?? -Infinity) < RETRY_AFTER_MS;
  if (!stale || failedRecently) return { ...saved, refreshing: false };

  refresh(key, work, now).catch((error) => console.error(`Atualização de ${key}:`, error));
  return { ...saved, refreshing: true };
}

/** Marca como velho sem apagar: a próxima visita mostra e atualiza. */
export function expire(key: string): void {
  db().prepare("UPDATE cache SET saved_at = 0 WHERE key = ?").run(key);
}

export function clearCache(): void {
  const current = state();
  current.generation += 1;
  current.running.clear();
  current.failedAt.clear();
  db().exec("DELETE FROM cache");
}
