"use server";

import { z } from "zod";
import { findRepositoryRecords } from "@/features/repositories/server/repository-store";
import { listCommits, listPulls } from "./server/explorer";
import { listIssues } from "./server/issues";
import { listRuns } from "./server/runs";

const id = z.number().int().positive();
const page = z.number().int().min(2).max(1000);
const text = z.string().max(4096);

function target(githubId: number) {
  const record = findRepositoryRecords(id.parse(githubId))[0];
  if (!record) throw new Error("Repositório não encontrado.");
  return { accountId: record.accountId, owner: record.owner, name: record.name };
}

const state = (closed: boolean) => (z.boolean().parse(closed) ? "closed" : "open");

export async function loadCommitsAction(githubId: number, branch: string, path: string, next: number) {
  return listCommits(target(githubId), text.parse(branch), { path: text.parse(path), page: page.parse(next) });
}

export async function loadPullsAction(githubId: number, closed: boolean, next: number) {
  return listPulls(target(githubId), state(closed), page.parse(next));
}

export async function loadIssuesAction(githubId: number, closed: boolean, next: number) {
  return listIssues(target(githubId), state(closed), page.parse(next));
}

export async function loadRunsAction(githubId: number, next: number) {
  return listRuns(target(githubId), page.parse(next));
}
