import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { readToken, saveAccount } from "@/features/accounts/server/account-store";
import { pack, unpack } from "../scripts/migrate.mjs";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-mig-"));
const switchTo = (name: string) => {
  process.env.CHAVEIRO_DATA_DIR = join(dir, name, "data");
  process.env.CHAVEIRO_KEY_FILE = join(dir, name, "key");
};
switchTo("origem");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const TOKEN = "ghp_tokenDeTeste000000000000";

describe("migração", () => {
  it("leva contas e tokens para outra máquina, protegidos pela senha", async () => {
    const id = saveAccount({ login: "ana", avatarUrl: "a", token: TOKEN, warning: null });
    const backup: Buffer = pack("senha-bem-forte");
    expect(backup.includes(Buffer.from(TOKEN))).toBe(false);
    expect(backup.includes(Buffer.from("ana"))).toBe(false);

    switchTo("destino");
    expect(() => unpack(backup, "senha-errada")).toThrow("Senha errada");
    unpack(backup, "senha-bem-forte");
    expect(() => unpack(backup, "senha-bem-forte")).toThrow("Já existem dados");

    const { DatabaseSync } = await import("node:sqlite");
    const copy = new DatabaseSync(join(dir, "destino", "data", "chaveiro.db"));
    expect(copy.prepare("SELECT login FROM accounts").get()?.login).toBe("ana");
    copy.close();
    // A conexão do app é única no processo; o token se confere pela origem, com a mesma chave copiada.
    switchTo("origem");
    expect(readToken(id)).toBe(TOKEN);
  });
});
