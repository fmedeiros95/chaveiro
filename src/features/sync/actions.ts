"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { syncAccount } from "./server/sync-account";

export async function syncAccountAction(accountId: number): Promise<ActionResult> {
  const result = await toActionResult(() => syncAccount(z.number().int().positive().parse(accountId)));
  revalidatePath("/", "layout");
  return result;
}
