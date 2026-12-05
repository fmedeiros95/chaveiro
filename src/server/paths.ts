import "server-only";
import { homedir } from "node:os";
import { join } from "node:path";

export function dataDir(): string {
  return process.env.CHAVEIRO_DATA_DIR ?? join(process.cwd(), "data");
}

/** A chave fica fora do projeto: copiar a pasta do app não leva os tokens junto. */
export function keyFile(): string {
  return process.env.CHAVEIRO_KEY_FILE ?? join(homedir(), ".config", "chaveiro", "key");
}
