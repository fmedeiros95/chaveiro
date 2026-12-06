"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { commitFiles } from "@/features/interact/server/write";
import { clearMemo } from "@/server/memo";
import { toActionResult } from "@/lib/action-result";
import { readBlob } from "./server/editor";

const id = z.number().int().positive();
const sha = z.string().regex(/^[0-9a-f]{40}$/);
const path = z.string().min(1).max(4096);

export async function readBlobAction(githubId: number, blob: string, file: string) {
  const record = findRepositoryRecords(id.parse(githubId))[0];
  if (!record) throw new Error("Repositório não encontrado.");
  return readBlob({ accountId: record.accountId, owner: record.owner, name: record.name }, sha.parse(blob), path.parse(file));
}

const commitInput = z.object({
  githubId: id,
  accountId: id,
  branch: z.string().trim().min(1).max(255),
  newBranch: z.boolean(),
  base: sha,
  message: z.string().trim().min(1, "Escreva a mensagem do commit.").max(65_000),
  changes: z
    .array(z.object({ path, content: z.string().max(10_000_000).nullable(), mode: z.enum(["100644", "100755"]).optional() }))
    .min(1, "Nada mudou ainda.")
    .max(500),
});

export async function commitAction(input: z.input<typeof commitInput>) {
  const parsed = commitInput.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message, commit: "" };
  const { githubId, accountId, ...rest } = parsed.data;
  let commit = "";
  const result = await toActionResult(async () => {
    commit = await commitFiles({ githubId, accountId }, rest);
  });
  clearMemo();
  const record = findRepositoryRecords(githubId)[0];
  if (record) revalidatePath(`/${record.owner}/${record.name}`, "layout");
  return { ...result, commit };
}
