export type RunState = "success" | "failure" | "pending" | "skipped";

export function runState(status: string, conclusion: string | null): RunState {
  if (status !== "completed") return "pending";
  if (conclusion === "success") return "success";
  if (conclusion === "skipped" || conclusion === "neutral" || conclusion === "cancelled") return "skipped";
  return "failure";
}

const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

/** O fim do log, onde o erro costuma estar, sem cores de terminal nem carimbo de hora. */
export function logTail(log: string, lines = 200): string {
  return log
    .trimEnd()
    .split("\n")
    .slice(-lines)
    .map((line) => line.replace(/^﻿?\d{4}-\d\d-\d\dT[\d:.]+Z /, "").replace(ANSI, ""))
    .join("\n");
}
