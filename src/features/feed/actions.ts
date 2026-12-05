"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { refreshCalendars, refreshFeed } from "./server/load-feed";

export async function refreshFeedAction(days: number): Promise<void> {
  const period = z.number().int().min(1).max(30).parse(days);
  // Se falhar, a tela continua com os dados que já tinha.
  await Promise.allSettled([refreshFeed(period), refreshCalendars()]);
  revalidatePath("/");
}
