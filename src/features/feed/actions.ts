"use server";

import { revalidatePath } from "next/cache";
import { clearFeedCache } from "./server/load-feed";

export async function refreshFeedAction(): Promise<void> {
  clearFeedCache();
  revalidatePath("/");
}
