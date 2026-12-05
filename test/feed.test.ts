import { describe, expect, it } from "vitest";
import { dailyTotals, level, mergeCalendars, streaks, toFeedItems, type RawRepo } from "@/features/feed/lib/feed";

const empty: RawRepo = { defaultBranchRef: null, pullRequests: { nodes: [] }, issues: { nodes: [] }, releases: { nodes: [] } };
const repo = { githubId: 1, fullName: "acme/api" };

describe("feed", () => {
  it("separa abertura e merge e ignora merge commit e o que é antigo", () => {
    const commit = { oid: "a", messageHeadline: "x", committedDate: "2026-12-02T10:00:00Z", additions: 3, deletions: 1, author: { name: "Ana", user: null }, parents: { totalCount: 1 } };
    const items = toFeedItems(
      {
        ...empty,
        defaultBranchRef: { target: { history: { nodes: [commit, { ...commit, oid: "m", parents: { totalCount: 2 } }] } } },
        pullRequests: { nodes: [{ number: 5, title: "pr", createdAt: "2026-11-01T00:00:00Z", mergedAt: "2026-12-03T00:00:00Z", closedAt: "2026-12-03T00:00:00Z", additions: 1, deletions: 0, author: { login: "ana" }, mergedBy: { login: "bia" } }] },
      },
      repo,
      "2026-12-01T00:00:00Z",
    );
    expect(items.map((i) => [i.kind, i.actor])).toEqual([["commit", "Ana"], ["pr_merged", "bia"]]);
  });

  it("preenche dias parados e usa o fuso de São Paulo", () => {
    const item = { key: "k", kind: "commit" as const, date: "2026-12-05T01:00:00Z", actor: "a", title: "t", repository: "a/b", githubId: 1, additions: 2, deletions: 1 };
    const days = dailyTotals([item], 3, Date.parse("2026-12-05T15:00:00Z"));
    expect(days.map((d) => [d.day, d.commits])).toEqual([["2026-12-03", 0], ["2026-12-04", 1], ["2026-12-05", 0]]);
  });

  it("soma contas e calcula sequências", () => {
    const days = mergeCalendars([
      [{ date: "2026-12-01", count: 1 }, { date: "2026-12-02", count: 0 }, { date: "2026-12-03", count: 2 }],
      [{ date: "2026-12-01", count: 2 }, { date: "2026-12-04", count: 1 }, { date: "2026-12-05", count: 0 }],
    ]);
    expect(days[0].count).toBe(3);
    expect(streaks(days)).toEqual({ current: 2, longest: 2 });
    expect([level(0, 10), level(1, 10), level(10, 10)]).toEqual([0, 1, 4]);
  });
});
