import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { tokenWarning } from "@/features/accounts/token-expiry";
import { claimRun } from "@/features/automation/server/background";
import { takeNew } from "@/features/automation/server/events";
import { parseExpiration } from "@/server/github/client";

const dir = mkdtempSync(join(tmpdir(), "chaveiro-auto-"));
process.env.CHAVEIRO_DATA_DIR = dir;
process.env.CHAVEIRO_KEY_FILE = join(dir, "key");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("automação", () => {
  const ci = { key: "ci:1", title: "CI quebrou", body: "a/b" };
  const review = { key: "review:x", title: "Pediram sua revisão", body: "x" };

  it("a primeira rodada só registra; depois avisa uma vez cada", () => {
    expect(takeNew([ci])).toEqual([]);
    expect(takeNew([ci, review])).toEqual([review]);
    expect(takeNew([ci, review])).toEqual([]);
  });

  it("volta a avisar quando o CI quebra de novo", () => {
    takeNew([review]);
    expect(takeNew([ci, review])).toEqual([ci]);
  });

  it("só uma instância pega a rodada dentro do intervalo", () => {
    expect(claimRun(1_000_000, 15)).toBe(true);
    expect(claimRun(1_000_000 + 60_000, 15)).toBe(false);
    expect(claimRun(1_000_000 + 15 * 60_000, 15)).toBe(true);
    expect(claimRun(9_999_999_999, 0)).toBe(false);
  });

  it("lê a validade do token e avisa perto do fim", () => {
    const expires = parseExpiration("2027-01-10 12:00:00 UTC");
    expect(expires).toBe("2027-01-10T12:00:00.000Z");
    expect(parseExpiration(null)).toBeNull();
    expect(tokenWarning(expires, Date.parse("2026-12-01"))).toBeNull();
    expect(tokenWarning(expires, Date.parse("2027-01-08T12:00:00Z"))).toContain("2 dia");
  });
});
