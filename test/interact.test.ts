import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { saveAccount } from "@/features/accounts/server/account-store";
import { ansiSegments, parseLog, runState } from "@/features/explorer/lib/runs";
import { mergePull, submitReview } from "@/features/interact/server/write";
import { replaceSnapshot } from "@/features/repositories/server/repository-store";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-write-"));
process.env.CHAVEIRO_DATA_DIR = dir;
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));
afterEach(() => vi.unstubAllGlobals());

// Nenhum teste fala com o GitHub: o fetch é sempre simulado.
function capture(response = new Response("{}")) {
  const calls: { url: string; method?: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body as string) });
    return response;
  });
  return calls;
}

describe("ações no GitHub", () => {
  const accountId = saveAccount({ login: "ana", avatarUrl: "a", token: "ghp_tokenDeTeste000000000000", warning: null });
  replaceSnapshot(accountId, {
    organizations: [],
    warning: null,
    repositories: [
      { id: 1, name: "api", owner: { login: "acme", type: "Organization" }, description: null, private: true, fork: false, archived: false, language: null, html_url: "", pushed_at: null },
    ],
  });
  const who = { githubId: 1, accountId };
  const head = "a".repeat(40);

  it("prende revisão e merge ao commit que foi visto", async () => {
    const calls = capture();
    await submitReview(who, 7, "APPROVE", "", head);
    await mergePull(who, 7, "squash", head);
    expect(calls).toEqual([
      { url: "https://api.github.com/repos/acme/api/pulls/7/reviews", method: "POST", body: { event: "APPROVE", body: "", commit_id: head } },
      { url: "https://api.github.com/repos/acme/api/pulls/7/merge", method: "PUT", body: { merge_method: "squash", sha: head } },
    ]);
  });

  it("não envia nada por conta sem acesso", async () => {
    const calls = capture();
    await expect(mergePull({ githubId: 1, accountId: 99 }, 7, "merge", head)).rejects.toThrow("não tem acesso");
    expect(calls).toEqual([]);
  });

  it("mostra o motivo que o GitHub deu", async () => {
    capture(new Response(JSON.stringify({ message: "Head branch was modified" }), { status: 409 }));
    await expect(mergePull(who, 7, "merge", head)).rejects.toThrow("Head branch was modified");
  });
});

describe("actions", () => {
  it("traduz o estado e limpa o log", () => {
    expect([runState("in_progress", null), runState("completed", "timed_out"), runState("completed", "cancelled")]).toEqual(["pending", "failure", "skipped"]);
    const log = [
      "2026-01-01T10:00:00.1Z solto",
      "2026-01-01T10:00:00.2Z ##[group]Run pnpm test",
      "2026-01-01T10:00:00.3Z \u001b[36;1mpnpm test\u001b[0m",
      "2026-01-01T10:00:00.4Z ##[endgroup]",
      "2026-01-01T10:00:00.5Z ##[error]Process completed with exit code 1.",
    ].join("\n");
    expect(parseLog(log)).toEqual([
      { title: null, lines: [{ n: 1, text: "solto", kind: "plain" }] },
      { title: { n: 2, text: "Run pnpm test", kind: "plain" }, lines: [{ n: 3, text: "\u001b[36;1mpnpm test\u001b[0m", kind: "plain" }] },
      { title: null, lines: [{ n: 5, text: "Process completed with exit code 1.", kind: "error" }] },
    ]);
    expect(parseLog(log, 1)).toEqual([{ title: null, lines: [{ n: 5, text: "Process completed with exit code 1.", kind: "error" }] }]);
    expect(ansiSegments("a\u001b[31;1mb\u001b[0mc")).toEqual([
      { text: "a", color: null, bold: false, dim: false },
      { text: "b", color: 31, bold: true, dim: false },
      { text: "c", color: null, bold: false, dim: false },
    ]);
  });
});
