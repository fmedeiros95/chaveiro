import "server-only";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { keyFile } from "@/server/paths";
import { shellQuote } from "../lib/commands";

/**
 * Mantém um atalho em caminho fixo (ao lado da chave) apontando para o Node e o
 * script atuais. Os repositórios clonados guardam só o caminho do atalho, então
 * continuam funcionando se o projeto mudar de pasta ou o Node mudar de versão.
 * Devolve o início do valor de credential.helper; falta só o login.
 */
export function installCredentialHelper(): string {
  const shim = join(dirname(keyFile()), "git-credential");
  const script = join(/* turbopackIgnore: true */ process.cwd(), "scripts", "git-credential.mjs");
  const content = `#!/bin/sh\nexec ${shellQuote(process.execPath)} ${shellQuote(script)} "$@"\n`;

  let current = "";
  try {
    current = readFileSync(shim, "utf8");
  } catch {
    // ainda não existe
  }
  if (current !== content) {
    mkdirSync(dirname(shim), { recursive: true, mode: 0o700 });
    writeFileSync(shim, content);
    chmodSync(shim, 0o700);
  }

  const home = `${homedir()}/`;
  const short = shim.startsWith(home) ? shim.slice(home.length) : null;
  return `!${short && /^[\w./-]+$/.test(short) ? `~/${short}` : shellQuote(shim)}`;
}
