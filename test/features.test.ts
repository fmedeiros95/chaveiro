import { describe, expect, it } from "vitest";
import { EMPTY_VIEW, readView, writeView } from "@/features/repositories/lib/url-filters";
import { cloneCommand, cloneScript, SSH_HOST_PATTERN } from "@/features/clone/lib/commands";
import { encodePath, isSha, parsePatch, parseRepoSegments, repoHref } from "@/features/explorer/lib/paths";
import { timeAgo } from "@/lib/format";

const repo = { owner: "acme", name: "api" };

const target = { ...repo, sshHost: "github-trabalho", credentialHelper: "!'node' '/x/h.mjs' 'ana'" };

describe("clone", () => {
  it("monta os comandos com a autenticação da conta", () => {
    expect(cloneCommand(target, "ssh")).toBe("git clone git@github-trabalho:acme/api.git");
    expect(cloneCommand(target, "gh")).toBe("gh repo clone acme/api");
    expect(cloneCommand(target, "token")).toBe(
      "git clone -c credential.helper= -c 'credential.helper=!'\\''node'\\'' '\\''/x/h.mjs'\\'' '\\''ana'\\''' https://github.com/acme/api.git",
    );
  });

  it("script separa por dono e pula o que existe", () => {
    expect(cloneScript([target], "ssh")).toBe("[ -d acme/api ] || git clone git@github-trabalho:acme/api.git acme/api");
  });

  it("recusa host que injetaria comando", () => {
    expect(["a b", "x;rm", "$(id)", "-oProxy"].some((h) => SSH_HOST_PATTERN.test(h))).toBe(false);
  });
});

describe("explorador", () => {
  it("codifica o caminho e recusa sair do repositório", () => {
    expect(encodePath("src/a b#.ts")).toBe("src/a%20b%23.ts");
    expect(() => encodePath("../../user")).toThrow("Caminho inválido");
    expect(repoHref(7, { ref: "feat/x", path: "a/b" })).toBe("/repos/7/arquivos/a/b?ref=feat%2Fx");
    expect(repoHref(7, { ref: "feat/x", tab: "commits", path: "a/b" })).toBe("/repos/7/commits?ref=feat%2Fx&path=a%2Fb");
  });

  it("mostra tempo relativo", () => {
    const now = Date.parse("2026-12-05T12:00:00Z");
    expect(timeAgo("2026-12-05T01:00:00Z", now)).toBe("hoje");
    expect(timeAgo("2024-12-01T00:00:00Z", now)).toContain("2");
  });
});

describe("filtros na URL", () => {
  it("sempre aponta para a lista e volta ao mesmo estado", () => {
    const view = { ...EMPTY_VIEW, owner: "acme", query: "api", accountId: 2 };
    expect(writeView(view)).toBe("/repos?q=api&conta=2&dono=acme");
    expect(readView(new URLSearchParams("q=api&conta=2&dono=acme"))).toEqual(view);
    expect(writeView(EMPTY_VIEW)).toBe("/repos");
  });
});

describe("detalhe de commit", () => {
  it("classifica as linhas do diff e valida o sha", () => {
    expect(parsePatch("@@ -1 +1 @@\n-a\n+b\n c").map((l) => l.kind)).toEqual(["hunk", "del", "add", "context"]);
    expect(["abc1234", "../x", "main"].map(isSha)).toEqual([true, false, false]);
    expect(repoHref(7, { commit: "abc1234" })).toBe("/repos/7/commits/abc1234");
  });

  it("monta URLs legíveis para abas e detalhes", () => {
    expect(repoHref(7)).toBe("/repos/7");
    expect(repoHref(7, { tab: "prs" })).toBe("/repos/7/pulls");
    expect(repoHref(7, { tab: "prs", state: "closed" })).toBe("/repos/7/pulls?estado=fechados");
    expect(repoHref(7, { tab: "prs", pull: 12, view: "arquivos" })).toBe("/repos/7/pulls/12/arquivos");
    expect(repoHref(7, { tab: "issues", issue: 3 })).toBe("/repos/7/issues/3");
    expect(repoHref(7, { tab: "actions", run: 99, log: 5 })).toBe("/repos/7/actions/99?log=5");
  });

  it("interpreta a URL de volta para a tela", () => {
    expect(parseRepoSegments([])).toEqual({ view: "files", path: "" });
    expect(parseRepoSegments(["arquivos", "src", "a.ts"])).toEqual({ view: "files", path: "src/a.ts" });
    expect(parseRepoSegments(["pulls", "12", "arquivos"])).toEqual({ view: "pull", number: 12, files: true });
    expect(parseRepoSegments(["actions", "99"])).toEqual({ view: "run", id: 99 });
    expect(parseRepoSegments(["pulls", "abc"])).toBeNull();
    expect(parseRepoSegments(["nada"])).toBeNull();
  });
});
