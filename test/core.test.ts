import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { scopeWarning } from "@/features/accounts/scopes";
import { listAccounts, saveAccount, deleteAccount, readToken } from "@/features/accounts/server/account-store";
import { filterRepositories, listOwners, mergeByRepository } from "@/features/repositories/lib/catalog";
import { listOrganizations, listRepositoryRecords } from "@/features/repositories/server/repository-store";
import { syncAccount } from "@/features/sync/server/sync-account";
import { isLocalHost } from "@/lib/local-host";
import { db } from "@/server/db";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-"));
process.env.CHAVEIRO_DATA_DIR = dir;
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));
afterEach(() => vi.unstubAllGlobals());

const TOKEN = "ghp_tokenDeTeste000000000000";
const repo = (id: number, owner: string, extra = {}) => ({
  id,
  name: `repo-${id}`,
  owner: { login: owner, type: owner === "acme" ? "Organization" : "User" },
  description: null,
  private: false,
  fork: false,
  archived: false,
  language: "TypeScript",
  html_url: `https://github.com/${owner}/repo-${id}`,
  pushed_at: "2026-01-01T00:00:00Z",
  permissions: { push: true },
  ...extra,
});

function fakeGitHub(options: { failRepos?: boolean } = {}) {
  vi.stubGlobal("fetch", async (url: string) => {
    const json = (body: unknown, headers: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), { headers });
    if (url.endsWith("/user")) return json({ login: "ana", avatar_url: "a" }, { "x-oauth-scopes": "repo, read:org" });
    if (url.includes("/user/orgs")) return json([{ login: "acme", avatar_url: "o" }]);
    if (options.failRepos) return new Response("", { status: 401 });
    if (url.includes("page=2") && !url.includes("per_page")) return json([repo(2, "acme", { private: true })]);
    return json([repo(1, "ana")], { link: '<https://api.github.com/user/repos?page=2>; rel="next"' });
  });
}

describe("contas e sincronização", () => {
  it("guarda o token cifrado e com a chave restrita ao dono", () => {
    const id = saveAccount({ login: "ana", avatarUrl: "a", token: TOKEN, warning: null });
    const stored = db().prepare("SELECT token FROM accounts WHERE id = ?").get(id) as { token: string };
    expect(stored.token).not.toContain(TOKEN);
    expect(readToken(id)).toBe(TOKEN);
    expect(statSync(join(dir, "key")).mode & 0o777).toBe(0o600);
    expect(Object.keys(listAccounts()[0])).not.toContain("token");
    expect(JSON.stringify(listAccounts())).not.toContain(TOKEN);
  });

  it("o git recebe o token pelo helper, e só para o github.com", () => {
    const ask = (host: string, action = "get") =>
      execFileSync(process.execPath, ["scripts/git-credential.mjs", "ana", action], {
        input: `protocol=https\nhost=${host}\n\n`,
        env: { ...process.env, CHAVEIRO_DATA_DIR: dir, CHAVEIRO_KEY_FILE: join(dir, "key") },
        encoding: "utf8",
      });
    expect(ask("github.com")).toBe(`username=ana\npassword=${TOKEN}\n`);
    expect(ask("evil.com")).toBe("");
    expect(ask("github.com", "store")).toBe("");
  });

  it("puxa todas as páginas e as organizações", async () => {
    fakeGitHub();
    const [account] = listAccounts();
    await syncAccount(account.id);
    expect(listRepositoryRecords().map((r) => r.githubId).sort()).toEqual([1, 2]);
    expect(listOrganizations().map((o) => o.login)).toEqual(["acme"]);
    expect(listAccounts()[0].syncedAt).not.toBeNull();
  });

  it("mantém a lista antiga se a sincronização falhar", async () => {
    fakeGitHub({ failRepos: true });
    await expect(syncAccount(listAccounts()[0].id)).rejects.toThrow("recusou o token");
    expect(listRepositoryRecords()).toHaveLength(2);
  });

  it("apaga os dados junto com a conta", () => {
    deleteAccount(listAccounts()[0].id);
    expect(listRepositoryRecords()).toEqual([]);
    expect(listOrganizations()).toEqual([]);
  });
});

describe("catálogo", () => {
  const record = (accountId: number, githubId: number, owner: string, isPrivate = false) => ({
    accountId,
    githubId,
    owner,
    ownerType: "Organization" as const,
    name: `repo-${githubId}`,
    description: null,
    private: isPrivate,
    fork: false,
    archived: false,
    language: null,
    htmlUrl: "",
    pushedAt: null,
    permission: "read" as const,
    ciState: null,
  });
  const all = mergeByRepository([record(1, 10, "acme"), record(2, 10, "acme"), record(2, 11, "beta", true)]);

  it("não duplica repositório visto por duas contas", () => {
    expect(all).toHaveLength(2);
    expect(all.find((r) => r.githubId === 10)?.access).toHaveLength(2);
  });

  it("filtra por conta, texto e visibilidade", () => {
    const base = { scope: "all" as const, query: "", accountId: null, owner: null, visibility: "all" as const };
    expect(filterRepositories(all, { ...base, accountId: 1 }).map((r) => r.githubId)).toEqual([10]);
    expect(filterRepositories(all, { ...base, query: "BETA 11" }).map((r) => r.githubId)).toEqual([11]);
    expect(filterRepositories(all, { ...base, visibility: "private" }).map((r) => r.githubId)).toEqual([11]);
  });

  it("lista organização mesmo sem repositório", () => {
    const owners = listOwners(all, [{ accountId: 1, login: "vazia", avatarUrl: "" }], [{ id: 1, login: "ana" }], 1);
    expect(owners.map((o) => [o.owner, o.kind, o.count])).toEqual([["acme", "org", 1], ["vazia", "org", 0]]);
  });
});

describe("proteções", () => {
  it("aceita só localhost", () => {
    expect(["localhost:3000", "127.0.0.1:3000", "[::1]:3000"].every(isLocalHost)).toBe(true);
    expect([null, "192.168.0.10:3000", "localhost.evil.com"].some(isLocalHost)).toBe(false);
  });

  it("avisa sobre escopos faltando", () => {
    expect(scopeWarning(["repo", "read:org"])).toBeNull();
    expect(scopeWarning(["repo"])).toContain("read:org");
    expect(scopeWarning(null)).toContain("fine-grained");
  });
});
