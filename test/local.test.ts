import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { toCiState } from "@/features/ci/server/ci-status";
import { parseRemote, parseStatus } from "@/features/local/lib/parse";
import { cloneRepository, findGitFolders, listClones, pullClone } from "@/features/local/server/clones";
import { searchRepositories } from "@/features/navigation/lib-search";
import { saveProjectsDir } from "@/features/settings/server/settings-store";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-local-"));
process.env.CHAVEIRO_DATA_DIR = join(dir, "data");
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("leitura do git", () => {
  it("entende o status", () => {
    const out = "# branch.head main\n# branch.upstream origin/main\n# branch.ab +2 -3\n1 .M x\n? y\n";
    expect(parseStatus(out)).toEqual({ branch: "main", ahead: 2, behind: 3, changes: 2, hasUpstream: true });
  });

  it("reconhece remotes do GitHub e ignora outros", () => {
    expect(parseRemote("https://github.com/acme/api.git")).toEqual({ owner: "acme", name: "api", https: true });
    expect(parseRemote("git@github-trabalho:acme/api.git")).toEqual({ owner: "acme", name: "api", https: false });
    expect(parseRemote("https://github.com.evil.com/acme/api")).toBeNull();
    expect(parseRemote("git@gitlab.com:acme/api.git")).toBeNull();
  });
});

describe("clones na máquina", () => {
  const root = join(dir, "projetos");
  const repo = join(root, "grupo", "app");

  it("encontra repositórios aninhados e mostra o estado", async () => {
    mkdirSync(repo, { recursive: true });
    execFileSync("git", ["init", "-q", "-b", "main", repo]);
    writeFileSync(join(repo, "novo.txt"), "x");
    saveProjectsDir(root);
    expect(await findGitFolders(root)).toEqual([repo]);
    const [clone] = await listClones();
    expect(clone).toMatchObject({ folder: join("grupo", "app"), branch: "main", changes: 1, fullName: null });
  });

  it("recusa pasta fora da lista e clone sem acesso", async () => {
    await expect(pullClone(dir)).rejects.toThrow("dentro da pasta de projetos");
    await expect(cloneRepository(1, 1)).rejects.toThrow("não tem acesso");
  });
});

describe("busca e CI", () => {
  it("põe favoritos na frente", () => {
    const list = [
      { id: 1, fullName: "a/api-web", favorite: false },
      { id: 2, fullName: "b/minha-api", favorite: true },
    ];
    expect(searchRepositories(list, "api").map((r) => r.id)).toEqual([2, 1]);
    expect(searchRepositories(list, "api b/").map((r) => r.id)).toEqual([2]);
  });

  it("traduz o estado do CI", () => {
    expect(["SUCCESS", "ERROR", "EXPECTED", undefined].map(toCiState)).toEqual(["success", "failure", "pending", null]);
  });
});
