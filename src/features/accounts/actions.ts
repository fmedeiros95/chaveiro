"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { syncAccount } from "@/features/sync/server/sync-account";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { clearCache } from "@/server/cache";
import { clearMemo } from "@/server/memo";
import { fetchViewer } from "@/server/github/client";
import { scopeWarning } from "./scopes";
import { SSH_HOST_PATTERN } from "@/features/clone/lib/commands";
import { deleteAccount, saveAccount, setSshHost } from "./server/account-store";

const tokenSchema = z.string().trim().regex(/^[A-Za-z0-9_]{20,255}$/, "Isso não parece um token do GitHub.");
const idSchema = z.number().int().positive();
// Vai parar num comando de terminal copiado: nada de espaços ou símbolos.
const sshHostSchema = z.string().trim().regex(SSH_HOST_PATTERN, "Use só letras, números, ponto, hífen ou _.");

export async function addAccountAction(rawToken: string): Promise<ActionResult> {
  const parsed = tokenSchema.safeParse(rawToken);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const result = await toActionResult(async () => {
    const token = parsed.data;
    const { user, scopes } = await fetchViewer(token);
    const id = saveAccount({
      login: user.login,
      avatarUrl: user.avatar_url,
      token,
      warning: scopeWarning(scopes),
    });
    await syncAccount(id);
  });
  clearCache();
  clearMemo();
  // Mesmo se a sincronização falhar, a conta salva precisa aparecer.
  revalidatePath("/", "layout");
  return result;
}

export async function removeAccountAction(accountId: number): Promise<ActionResult> {
  const result = await toActionResult(async () => deleteAccount(idSchema.parse(accountId)));
  // Nada do que a conta removida enxergava pode continuar guardado.
  clearCache();
  clearMemo();
  revalidatePath("/", "layout");
  return result;
}

export async function setSshHostAction(accountId: number, sshHost: string): Promise<ActionResult> {
  const parsed = sshHostSchema.safeParse(sshHost);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const result = await toActionResult(async () => setSshHost(idSchema.parse(accountId), parsed.data));
  revalidatePath("/", "layout");
  return result;
}
