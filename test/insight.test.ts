import { describe, expect, it } from "vitest";
import { summarize } from "@/features/activity/lib/summary";
import { classify } from "@/features/cleanup/lib/classify";
import type { Repository } from "@/features/repositories/types";
import { buildCodeQuery } from "@/features/search/lib/query";

describe("visão geral", () => {
  it("a busca nunca sai do dono escolhido", () => {
    expect(buildCodeQuery("useAuth org:outro repo:a/b", "acme", true)).toBe("useAuth   org:acme".replace("   ", " "));
    expect(buildCodeQuery("x", "ana", false)).toBe("x user:ana");
  });

  it("resume sem commits de merge", () => {
    const c = { sha: "1", author: "ana", mine: true, date: "", repository: "a/b", githubId: 1 };
    expect(summarize([{ ...c, message: "feat: x" }, { ...c, message: "Merge pull request #1" }])).toBe("a/b\n- feat: x");
  });

  it("só sugere faxina no que você administra", () => {
    const base = { archived: false, fork: false, pushedAt: "2024-01-01", access: [{ accountId: 1, permission: "admin" }] };
    const repos = [
      { ...base, githubId: 1 },
      { ...base, githubId: 2, fork: true },
      { ...base, githubId: 3, access: [{ accountId: 1, permission: "read" }] },
      { ...base, githubId: 4, archived: true },
    ] as Repository[];
    const result = classify(repos, Date.parse("2026-12-05"));
    expect([result.stale, result.forks, result.archived].map((list) => list.map((r) => r.githubId))).toEqual([[1], [2], [4]]);
  });
});
