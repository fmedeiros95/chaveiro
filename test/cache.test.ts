import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { clearCache, refresh, swr } from "@/server/cache";
import { memo } from "@/server/memo";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-cache-"));
process.env.CHAVEIRO_DATA_DIR = dir;
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const MINUTE = 60_000;
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

describe("cache no banco", () => {
  it("só espera na primeira vez; depois entrega o salvo e atualiza por trás", async () => {
    let n = 0;
    const work = async () => ++n;
    expect(await swr("a", MINUTE, work, 0)).toMatchObject({ value: 1, refreshing: false });
    expect(await swr("a", MINUTE, work, 1000)).toMatchObject({ value: 1, refreshing: false });
    expect(await swr("a", MINUTE, work, 2 * MINUTE)).toMatchObject({ value: 1, refreshing: true });
    await settle();
    expect(await swr("a", MINUTE, work, 2 * MINUTE)).toMatchObject({ value: 2, refreshing: false });
  });

  it("mantém o antigo se a atualização falhar e não fica insistindo", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await refresh("b", async () => "bom", 0);
    const failing = vi.fn(async () => {
      throw new Error("fora do ar");
    });
    expect((await swr("b", MINUTE, failing, 2 * MINUTE)).value).toBe("bom");
    await settle();
    expect(await swr("b", MINUTE, failing, 2 * MINUTE + 1000)).toMatchObject({ value: "bom", refreshing: false });
    expect(failing).toHaveBeenCalledTimes(1);
  });

  it("apaga tudo, inclusive o que estava sendo buscado", async () => {
    let finish!: (value: string) => void;
    const pending = refresh("c", () => new Promise<string>((resolve) => (finish = resolve)));
    clearCache();
    finish("de uma conta removida");
    await pending;
    expect(await swr("c", MINUTE, async () => "novo")).toMatchObject({ value: "novo" });
  });

  it("a memória curta junta pedidos iguais e não guarda erro", async () => {
    const work = vi.fn(async () => 1);
    await Promise.all([memo("k", work), memo("k", work)]);
    expect(work).toHaveBeenCalledTimes(1);
    await expect(memo("x", async () => Promise.reject(new Error("falhou")))).rejects.toThrow();
    expect(await memo("x", async () => 2)).toBe(2);
  });
});
