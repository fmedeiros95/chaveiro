"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notify } from "@/features/automation/server/notify";
import { CODE_THEMES } from "@/features/editor/lib/code-theme";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { SYNC_OPTIONS, writeSetting } from "./server/settings-store";

export async function saveAutomationAction(minutes: number, notifications: boolean): Promise<ActionResult> {
  const result = await toActionResult(() => {
    const value = z.number().refine((n) => SYNC_OPTIONS.includes(n), "Intervalo inválido.").parse(minutes);
    writeSetting("sync_minutes", String(value));
    writeSetting("notifications", z.boolean().parse(notifications) ? "on" : "off");
  });
  revalidatePath("/ajustes");
  return result;
}

export async function saveCodeThemeAction(theme: string): Promise<ActionResult> {
  const result = await toActionResult(() => {
    writeSetting("code_theme", z.enum(Object.keys(CODE_THEMES) as [string, ...string[]]).parse(theme));
  });
  // A aba Arquivos pinta o código no servidor com o tema escolhido.
  revalidatePath("/repos", "layout");
  revalidatePath("/ajustes");
  return result;
}

export async function testNotificationAction(): Promise<ActionResult> {
  return toActionResult(async () => {
    await notify("Chaveiro", "As notificações estão funcionando.").catch((error: unknown) => {
      console.error("Falha ao notificar:", error);
      const hint =
        process.platform === "win32"
          ? "Confira se as notificações do Windows estão ativadas para o Windows PowerShell."
          : "Confira se o comando notify-send existe.";
      throw new Error(`Não consegui notificar. ${hint}`);
    });
  });
}
