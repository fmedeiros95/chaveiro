"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { syncAccount } from "@/features/sync/server/sync-account";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { fetchViewer } from "@/server/github/client";
import { scopeWarning } from "./scopes";
import { deleteAccount, saveAccount } from "./server/account-store";

const tokenSchema = z.string().trim().regex(/^[A-Za-z0-9_]{20,255}$/, "Isso não parece um token do GitHub.");
const idSchema = z.number().int().positive();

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
  // Mesmo se a sincronização falhar, a conta salva precisa aparecer.
  revalidatePath("/");
  return result;
}

export async function removeAccountAction(accountId: number): Promise<ActionResult> {
  const result = await toActionResult(async () => deleteAccount(idSchema.parse(accountId)));
  revalidatePath("/");
  return result;
}
