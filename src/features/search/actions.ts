"use server";

import { z } from "zod";
import { searchableOwners, searchCode } from "./server/code-search";

export async function loadMatchesAction(login: string, terms: string, page: number) {
  const owner = searchableOwners().find((o) => o.login === login);
  if (!owner) throw new Error("Dono não encontrado.");
  const result = await searchCode(z.string().min(1).max(200).parse(terms), owner, z.number().int().min(2).max(50).parse(page));
  return { items: result.matches, hasMore: result.hasMore };
}
