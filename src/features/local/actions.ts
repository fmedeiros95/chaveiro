"use server";

import { statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, resolve } from "node:path";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { saveProjectsDir } from "@/features/settings/server/settings-store";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { cloneRepository, fetchAll, fetchClone, openInEditor, pullClone } from "./server/clones";

const path = z.string().min(1).max(4096);
const id = z.number().int().positive();

async function andRefresh(work: () => Promise<void>): Promise<ActionResult> {
  const result = await toActionResult(work);
  revalidatePath("/clones");
  return result;
}

export const fetchCloneAction = async (target: string) => andRefresh(() => fetchClone(path.parse(target)));
export const pullCloneAction = async (target: string) => andRefresh(() => pullClone(path.parse(target)));
export const openCloneAction = async (target: string) => toActionResult(() => openInEditor(path.parse(target)));

export const fetchAllAction = async () =>
  andRefresh(async () => {
    const failed = await fetchAll();
    if (failed) throw new Error(`Não consegui verificar ${failed} repositório(s). Os demais foram atualizados.`);
  });

export async function cloneAction(githubId: number, accountId: number) {
  let destination = "";
  const result = await andRefresh(async () => {
    destination = await cloneRepository(id.parse(githubId), id.parse(accountId));
  });
  return result.ok ? { ok: true as const, destination } : result;
}

export async function saveProjectsDirAction(value: string): Promise<ActionResult> {
  return andRefresh(async () => {
    const text = path.parse(value.trim()).replace(/^~(?=\/|$)/, homedir());
    if (!isAbsolute(text) || !statSync(text, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error("Informe o caminho completo de uma pasta que já existe.");
    }
    if (resolve(text) === "/") throw new Error("Escolha uma pasta mais específica que a raiz do sistema.");
    saveProjectsDir(resolve(text));
  });
}
