import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** Notificação do sistema. O texto vai como argumento, nunca por um shell. */
export async function notify(title: string, body: string): Promise<void> {
  // O corpo aceita marcação: o que vem do GitHub precisa ser escapado.
  const safe = body.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  await promisify(execFile)("notify-send", ["--app-name=Chaveiro", "--icon=dialog-password", "--", title, safe], {
    timeout: 10_000,
  });
}
