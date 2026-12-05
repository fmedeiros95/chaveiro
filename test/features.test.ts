import { describe, expect, it } from "vitest";
import { EMPTY_VIEW, readView, writeView } from "@/features/repositories/lib/url-filters";
import { cloneCommand, cloneScript, SSH_HOST_PATTERN } from "@/features/clone/lib/commands";
import { encodePath, repoHref } from "@/features/explorer/lib/paths";
import { timeAgo } from "@/lib/format";

const repo = { owner: "acme", name: "api" };

describe("clone", () => {
  it("monta os comandos e usa o host SSH da conta", () => {
    expect(cloneCommand(repo, "ssh", "github-trabalho")).toBe("git clone git@github-trabalho:acme/api.git");
    expect(cloneCommand(repo, "https", "x")).toBe("git clone https://github.com/acme/api.git");
    expect(cloneCommand(repo, "gh", "x")).toBe("gh repo clone acme/api");
  });

  it("script separa por dono e pula o que existe", () => {
    expect(cloneScript([{ ...repo, sshHost: "github.com" }], "ssh")).toBe(
      "[ -d acme/api ] || git clone git@github.com:acme/api.git acme/api",
    );
  });

  it("recusa host que injetaria comando", () => {
    expect(["a b", "x;rm", "$(id)", "-oProxy"].some((h) => SSH_HOST_PATTERN.test(h))).toBe(false);
  });
});

describe("explorador", () => {
  it("codifica o caminho e recusa sair do repositório", () => {
    expect(encodePath("src/a b#.ts")).toBe("src/a%20b%23.ts");
    expect(() => encodePath("../../user")).toThrow("Caminho inválido");
    expect(repoHref(7, { ref: "feat/x", path: "a/b" })).toBe("/repo/7?ref=feat%2Fx&path=a%2Fb");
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
    expect(writeView(view)).toBe("/?q=api&conta=2&dono=acme");
    expect(readView(new URLSearchParams("q=api&conta=2&dono=acme"))).toEqual(view);
    expect(writeView(EMPTY_VIEW)).toBe("/");
  });
});
