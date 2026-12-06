import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { codeToHtml } from "shiki";
import { saveAccount } from "@/features/accounts/server/account-store";
import { MONOKAI_VIBRANT, shikiThemeName, toCodeTheme } from "@/features/editor/lib/code-theme";
import { branchProblem, buildTree, listChanges, newFileProblem, parentsOf, type TreeItem } from "@/features/editor/lib/tree";
import { editorHref } from "@/features/explorer/lib/paths";
import { commitFiles } from "@/features/interact/server/write";
import { replaceSnapshot } from "@/features/repositories/server/repository-store";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-editor-"));
process.env.CHAVEIRO_DATA_DIR = dir;
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));
afterEach(() => vi.unstubAllGlobals());

const item = (path: string, type: TreeItem["type"] = "blob"): TreeItem => ({ path, type, mode: type === "tree" ? "040000" : "100644", sha: "x", size: 1 });
const items = [item("src", "tree"), item("src/lib", "tree"), item("src/lib/a.ts"), item("src/b.ts"), item("README.md"), item("vendor", "commit")];

describe("árvore do editor", () => {
  it("monta pastas primeiro, com criados e sem apagados", () => {
    const tree = buildTree(items, ["src/novo.ts", "docs/guia.md"], new Set(["src/b.ts"]));
    const names = (nodes: typeof tree): unknown => nodes.map((n) => (n.kind === "dir" ? { [n.name]: names(n.children) } : `${n.name}:${n.kind}`));
    expect(names(tree)).toEqual([{ docs: ["guia.md:file"] }, { src: [{ lib: ["a.ts:file"] }, "novo.ts:file"] }, "README.md:file", "vendor:submodule"]);
  });

  it("lista as pastas acima de um arquivo", () => {
    expect(parentsOf("a/b/c.ts")).toEqual(["a", "a/b"]);
    expect(parentsOf("c.ts")).toEqual([]);
  });

  it("separa criado, alterado e apagado", () => {
    const changes = listChanges(
      { "a.ts": { original: "1", value: "2" }, "b.ts": { original: "1", value: "1" }, "c.ts": { original: null, value: "" }, "d.ts": { original: "1", value: "2" } },
      new Set(["d.ts"]),
    );
    expect(changes).toEqual([
      { path: "a.ts", kind: "modified" },
      { path: "c.ts", kind: "added" },
      { path: "d.ts", kind: "deleted" },
    ]);
  });

  it("recusa caminho de arquivo novo que não cabe", () => {
    const problem = (path: string) => newFileProblem(path, items, ["novo.ts"], new Set(["src/b.ts"]));
    expect(problem("src/c.ts")).toBeNull();
    expect(problem("src/b.ts")).toBeNull(); // apagado: o nome ficou livre
    expect(problem("README.md")).toMatch("Já existe um arquivo");
    expect(problem("novo.ts")).toMatch("Já existe um arquivo");
    expect(problem("src/lib")).toMatch("pasta");
    expect(problem("README.md/x")).toMatch("é um arquivo");
    expect(problem("a//b")).toMatch("barra");
    expect(problem("../fora")).toMatch("inválido");
  });

  it("valida nome de branch nova", () => {
    expect(branchProblem("feat/editor", ["main"])).toBeNull();
    expect(branchProblem("main", ["main"])).toMatch("já existe");
    for (const bad of ["com espaço", "a..b", "x.lock", "/a", "a/", ".a", "a/.b", "a~1", "@"]) expect(branchProblem(bad, [])).toMatch("inválido");
  });

  it("monta o link do editor", () => {
    expect(editorHref({ owner: "acme", name: "api" })).toBe("/acme/api/editor");
    expect(editorHref({ owner: "acme", name: "api" }, { ref: "feat/x", path: "src/a b.ts" })).toBe("/acme/api/editor/src/a%20b.ts?ref=feat%2Fx");
  });
});

describe("tema do código", () => {
  it("usa o Monokai Vibrant por padrão e o GitHub quando segue o sistema", () => {
    expect([toCodeTheme(undefined), toCodeTheme("qualquer"), toCodeTheme("sistema")]).toEqual(["monokai-vibrant", "monokai-vibrant", "sistema"]);
    expect([shikiThemeName("monokai-vibrant", false), shikiThemeName("sistema", false), shikiThemeName("sistema", true)]).toEqual([
      "monokai-vibrant",
      "github-light",
      "github-dark",
    ]);
  });

  it("pinta com as cores do Monokai Vibrant", async () => {
    const html = await codeToHtml('const a = "texto";', { lang: "ts", theme: MONOKAI_VIBRANT });
    expect(html).toContain("background-color:#16171D");
    expect(html).toContain("color:#FFD945"); // string
  });
});

describe("commit pelo editor", () => {
  const accountId = saveAccount({ login: "ana", avatarUrl: "a", token: "ghp_tokenDeTeste000000000000", warning: null });
  replaceSnapshot(accountId, {
    organizations: [],
    warning: null,
    repositories: [
      { id: 1, name: "api", owner: { login: "acme", type: "Organization" }, description: null, private: true, fork: false, archived: false, language: null, html_url: "", pushed_at: null },
    ],
  });
  const who = { githubId: 1, accountId };
  const base = "b".repeat(40);
  const changes = [
    { path: "src/a.ts", content: "novo" },
    { path: "velho.txt", content: null },
    { path: "run.sh", content: "echo", mode: "100755" as const },
  ];

  function github(refResponse = new Response("{}")) {
    const calls: { url: string; method?: string; body: unknown }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body as string) });
      if (url.endsWith(`/git/commits/${base}`)) return new Response(JSON.stringify({ tree: { sha: "t0" } }));
      if (url.endsWith("/git/trees")) return new Response(JSON.stringify({ sha: "t1" }));
      if (url.endsWith("/git/commits")) return new Response(JSON.stringify({ sha: "c1" }));
      return refResponse;
    });
    return calls;
  }

  it("cria árvore e commit em cima do que foi aberto e avança a branch sem forçar", async () => {
    const calls = github();
    expect(await commitFiles(who, { branch: "feat/x", base, message: "feat: teste", changes, newBranch: false })).toBe("c1");
    const api = "https://api.github.com/repos/acme/api";
    expect(calls).toEqual([
      { url: `${api}/git/commits/${base}`, method: "GET", body: undefined },
      {
        url: `${api}/git/trees`,
        method: "POST",
        body: {
          base_tree: "t0",
          tree: [
            { path: "src/a.ts", mode: "100644", type: "blob", content: "novo" },
            { path: "velho.txt", mode: "100644", type: "blob", sha: null },
            { path: "run.sh", mode: "100755", type: "blob", content: "echo" },
          ],
        },
      },
      { url: `${api}/git/commits`, method: "POST", body: { message: "feat: teste", tree: "t1", parents: [base] } },
      { url: `${api}/git/refs/heads/feat/x`, method: "PATCH", body: { sha: "c1", force: false } },
    ]);
  });

  it("cria a branch nova apontando para o commit", async () => {
    const calls = github();
    await commitFiles(who, { branch: "nova", base, message: "m", changes, newBranch: true });
    expect(calls.at(-1)).toEqual({ url: "https://api.github.com/repos/acme/api/git/refs", method: "POST", body: { ref: "refs/heads/nova", sha: "c1" } });
  });

  it("explica quando a branch andou desde que o editor abriu", async () => {
    github(new Response(JSON.stringify({ message: "Update is not a fast forward" }), { status: 422 }));
    await expect(commitFiles(who, { branch: "main", base, message: "m", changes, newBranch: false })).rejects.toThrow("recebeu commits");
  });
});
