import "server-only";

const TTL_MS = 60_000;
const LIMIT = 300;

const store = globalThis as typeof globalThis & { chaveiroMemo?: Map<string, { at: number; value: Promise<unknown> }> };

/** Memória curta para voltar a uma pasta sem perguntar tudo de novo. */
export function memo<T>(key: string, work: () => Promise<T>): Promise<T> {
  const entries = (store.chaveiroMemo ??= new Map());
  const hit = entries.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;

  const value = work();
  entries.set(key, { at: Date.now(), value });
  // O Map guarda a ordem de inserção: sai o mais antigo.
  if (entries.size > LIMIT) entries.delete(entries.keys().next().value!);
  value.catch(() => entries.delete(key));
  return value;
}

export const clearMemo = () => store.chaveiroMemo?.clear();
