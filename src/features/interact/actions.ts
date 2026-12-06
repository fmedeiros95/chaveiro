"use server";

import { revalidatePath } from "next/cache";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { z } from "zod";
import { expire } from "@/server/cache";
import { clearMemo } from "@/server/memo";
import { type ActionResult, toActionResult } from "@/lib/action-result";
import { addComment, mergePull, rerunFailedJobs, setIssueState, submitReview, type Who } from "./server/write";

const id = z.number().int().positive();
const who = z.object({ githubId: id, accountId: id });
const body = z.string().trim().max(65_000);
const required = body.min(1, "Escreva o texto antes de enviar.");
const sha = z.string().regex(/^[0-9a-f]{40}$/);

async function act(githubId: number, work: () => Promise<void>): Promise<ActionResult> {
  const result = await toActionResult(work);
  expire("inbox");
  clearMemo();
  const record = findRepositoryRecords(Number(githubId))[0];
  if (record) revalidatePath(`/${record.owner}/${record.name}`, "layout");
  return result;
}

export async function commentAction(w: Who, number: number, text: string) {
  return act(w.githubId, () => addComment(who.parse(w), id.parse(number), required.parse(text)));
}

export async function reviewAction(w: Who, number: number, verdict: string, text: string, head: string) {
  return act(w.githubId, () => {
    const event = z.enum(["APPROVE", "REQUEST_CHANGES"]).parse(verdict);
    const message = event === "REQUEST_CHANGES" ? required.parse(text) : body.parse(text);
    return submitReview(who.parse(w), id.parse(number), event, message, sha.parse(head));
  });
}

export async function mergeAction(w: Who, number: number, method: string, head: string) {
  return act(w.githubId, () =>
    mergePull(who.parse(w), id.parse(number), z.enum(["merge", "squash", "rebase"]).parse(method), sha.parse(head)),
  );
}

export async function issueStateAction(w: Who, number: number, state: string) {
  return act(w.githubId, () => setIssueState(who.parse(w), id.parse(number), z.enum(["open", "closed"]).parse(state)));
}

export async function rerunAction(w: Who, runId: number) {
  return act(w.githubId, () => rerunFailedJobs(who.parse(w), id.parse(runId)));
}
