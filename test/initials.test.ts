import { expect, it } from "vitest";
import { initials } from "../src/lib/initials";

it("monta as iniciais do avatar sem foto", () => {
  expect(initials("Matheus Bueno Mongarde")).toBe("MM");
  expect(initials("fmedeiros95")).toBe("F");
  expect(initials("Élida")).toBe("É");
  expect(initials("?")).toBe("?");
  expect(initials("")).toBe("?");
});
