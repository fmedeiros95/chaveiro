"use server";

import { revalidatePath } from "next/cache";
import { refreshInbox } from "./server/inbox";

export async function refreshInboxAction(): Promise<void> {
  await refreshInbox().catch((error) => console.error("Pendências:", error));
  revalidatePath("/pendencias");
}
