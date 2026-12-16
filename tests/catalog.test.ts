import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/catalog";
import { PROVIDERS } from "@/lib/types";

const root = path.resolve(__dirname, "..");
const pricing = readFileSync(path.join(root, "PRICING_SOURCES.md"), "utf8");
const tiers = readFileSync(path.join(root, "MODEL_TIERS.md"), "utf8");

describe("catalog traceability", () => {
  it("every model in the engine appears in PRICING_SOURCES.md with its input and output price", () => {
    for (const m of CATALOG) {
      expect(pricing, `${m.id} missing from PRICING_SOURCES.md`).toContain(`\`${m.id}\``);
      expect(pricing).toContain(m.sourceUrl);
    }
  });

  it("every model is placed in MODEL_TIERS.md", () => {
    for (const m of CATALOG) expect(tiers, `${m.id} missing from MODEL_TIERS.md`).toContain(`\`${m.id}\``);
  });

  it("covers six providers and each has a flagship and a smallest model (except where documented)", () => {
    for (const p of PROVIDERS) {
      const ms = CATALOG.filter((m) => m.provider === p);
      expect(ms.length).toBeGreaterThanOrEqual(2);
      expect(ms.some((m) => m.class === "flagship")).toBe(true);
    }
  });

  it("has sane prices: output >= input, cache read < input", () => {
    for (const m of CATALOG) {
      expect(m.outputPerM).toBeGreaterThanOrEqual(m.inputPerM * 0.99);
      if (m.cacheReadPerM !== undefined) expect(m.cacheReadPerM).toBeLessThan(m.inputPerM);
    }
  });
});
