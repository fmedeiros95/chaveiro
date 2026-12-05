import { describe, expect, it } from "vitest";
import { buildTimeline, toChecks } from "@/features/explorer/lib/pull";

describe("pull request", () => {
  it("ordena a conversa e esconde revisões vazias ou em rascunho", () => {
    const user = { login: "ana" };
    const items = buildTimeline(
      [{ id: 1, user, body: "oi", created_at: "2026-01-02" }],
      [
        { id: 2, user, body: "", state: "APPROVED", submitted_at: "2026-01-03" },
        { id: 3, user, body: "", state: "COMMENTED", submitted_at: "2026-01-01" },
        { id: 4, user, body: "x", state: "PENDING" },
      ],
      [{ id: 5, user: null, body: "aqui", created_at: "2026-01-01", path: "a.ts", diff_hunk: "@@\n1\n2\n3\n4\n5" }],
    );
    expect(items.map((i) => i.key)).toEqual(["l5", "c1", "r2"]);
    expect(items[0].file?.hunk).toBe("2\n3\n4\n5");
  });

  it("põe falhas na frente e descarta link que não é https", () => {
    const checks = toChecks([
      { __typename: "CheckRun", name: "build", status: "COMPLETED", conclusion: "SUCCESS", detailsUrl: "https://ci" },
      { __typename: "CheckRun", name: "e2e", status: "IN_PROGRESS", conclusion: null, detailsUrl: null },
      { __typename: "StatusContext", context: "deploy", state: "ERROR", targetUrl: "javascript:alert(1)" },
    ]);
    expect(checks.map((c) => [c.name, c.state, c.url])).toEqual([
      ["deploy", "failure", null],
      ["e2e", "pending", null],
      ["build", "success", "https://ci"],
    ]);
  });
});
