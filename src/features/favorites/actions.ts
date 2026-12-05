"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setFavorite } from "./server/favorite-store";

export async function setFavoriteAction(githubId: number, favorite: boolean): Promise<void> {
  setFavorite(z.number().int().positive().parse(githubId), z.boolean().parse(favorite));
  revalidatePath("/", "layout");
}
