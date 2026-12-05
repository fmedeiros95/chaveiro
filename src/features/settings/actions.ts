"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notify } from "@/features/automation/server/notify";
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
