import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/catalog";
import { cacheHitRate, entryCost, planCost } from "@/lib/engine/cost";
import { analyseLine, buildReport } from "@/lib/engine/optimize";
import { meetsRequirement } from "@/lib/tiers";
import { line } from "./helpers";

const near = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("current cost", () => {
  it("matches hand-computed list-price spend", () => {
    // 100k req x (2000 in x $2.50 + 300 out x $10) per 1M = 100k x (0.005 + 0.003) = $800
    const r = analyseLine(line());
    near(r.currentMonthly, 800);
  });

  it("applies the DeepSeek peak/off-peak blend to every token price", () => {
    const m = getModel("deepseek-v4-1-flash");
    const c = entryCost({ model: m, share: 1 }, line({ modelId: m.id, repeatedPrefixShare: 0 }), { cache: false, batch: false }).cost;
    const raw = 100_000 * ((2000 * 0.15 + 300 * 0.6) / 1e6);
    near(c, raw * (1 + 35 / 168));
  });
});

describe("downgrade lever respects quality tiers", () => {
  it("never recommends a model below the 'frontier' bar", () => {
    const r = analyseLine(line({ modelId: "gpt-6-3-astra", task: "code", quality: "frontier" }));
    expect(meetsRequirement(getModel(r.targetModelId), "code", "frontier")).toBe(true);
    expect(getModel(r.targetModelId).class).toBe("flagship");
  });

  it("moves a legacy flagship to a cheaper model when 'good enough' is fine", () => {
    const r = analyseLine(line({ modelId: "claude-opus-4-1", quality: "good_enough" }));
    expect(r.targetModelId).not.toBe("claude-opus-4-1");
    expect(r.levers.downgrade).toBeGreaterThan(0);
  });

  it("never recommends preview or legacy models", () => {
    for (const q of ["frontier", "good_enough", "cheapest"] as const) {
      const r = analyseLine(line({ modelId: "claude-opus-4-1", quality: q, task: "classification" }));
      const t = getModel(r.targetModelId);
      expect(t.preview).toBeFalsy();
      expect(t.legacy && t.id !== "claude-opus-4-1").toBeFalsy();
    }
  });

  it("flags a current model that is already below the stated bar and does not invent a saving from a swap", () => {
    const r = analyseLine(line({ modelId: "gpt-6-luna", quality: "frontier", task: "agentic" }));
    expect(r.status).toBe("below_bar");
    expect(r.targetModelId).toBe("gpt-6-luna");
    expect(r.levers.downgrade).toBe(0);
  });
});

describe("prompt caching", () => {
  it("uses the provider's real cache read price (Anthropic Sonnet 5.5, steady traffic)", () => {
    const m = getModel("claude-sonnet-5-5");
    const l = line({ modelId: m.id, requestsPerMonth: 1_000_000, avgInputTokens: 4000, avgOutputTokens: 100, repeatedPrefixShare: 0.5 });
    const hit = cacheHitRate(m, l.requestsPerMonth);
    near(hit, 0.9); // capped
    const cached = entryCost({ model: m, share: 1 }, l, { cache: true, batch: false });
    const rest = 2000 * 2;
    const prefix = 2000 * (0.9 * 0.1 + 0.1 * 2.5);
    const out = 100 * 10;
    near(cached.cost, (1_000_000 * (rest + prefix + out)) / 1e6);
    expect(cached.cacheUsed).toBe(true);
  });

  it("gives no caching saving when the shared prefix is below the provider minimum", () => {
    const r = analyseLine(line({ modelId: "claude-sonnet-4-6", avgInputTokens: 1500, repeatedPrefixShare: 0.2, quality: "frontier" }));
    expect(r.levers.caching).toBe(0);
  });

  it("gives (almost) no caching saving at very low volume because the cache expires between calls", () => {
    const m = getModel("claude-sonnet-5-5");
    expect(cacheHitRate(m, 100)).toBeLessThan(0.02);
  });

  it("reports zero caching saving when the user already caches", () => {
    const r = analyseLine(line({ usesCaching: true }));
    expect(r.levers.caching).toBe(0);
  });
});

describe("batch pricing", () => {
  it("discounts only the share of traffic that can wait", () => {
    const m = getModel("gpt-6-2-sol");
    const l = line({ modelId: m.id, repeatedPrefixShare: 0, batchableShare: 0.25 });
    const plain = entryCost({ model: m, share: 1 }, l, { cache: false, batch: false }).cost;
    const batched = entryCost({ model: m, share: 1 }, l, { cache: false, batch: true }).cost;
    near(batched, plain * (1 - 0.25 * 0.5));
  });

  it("applies no batch discount on a provider without a batch API (Mistral)", () => {
    const m = getModel("mistral-small-4");
    const l = line({ modelId: m.id, repeatedPrefixShare: 0, batchableShare: 1 });
    near(entryCost({ model: m, share: 1 }, l, { cache: false, batch: true }).cost, entryCost({ model: m, share: 1 }, l, { cache: false, batch: false }).cost);
  });

  it("does not stack batch and cache discounts on Groq: takes the cheaper of the two", () => {
    const m = getModel("groq-gpt-oss-120b");
    const l = line({ modelId: m.id, requestsPerMonth: 2_000_000, avgInputTokens: 4000, avgOutputTokens: 50, repeatedPrefixShare: 0.9, batchableShare: 1 });
    const both = entryCost({ model: m, share: 1 }, l, { cache: true, batch: true }).cost;
    const batchOnly = entryCost({ model: m, share: 1 }, l, { cache: false, batch: true }).cost;
    const cacheOnly = entryCost({ model: m, share: 1 }, l, { cache: true, batch: false }).cost;
    near(both, Math.min(batchOnly, cacheOnly));
  });
});

describe("levers do not double count", () => {
  const cases = [
    line({ modelId: "gpt-4o", repeatedPrefixShare: 0.7, batchableShare: 0.4 }),
    line({ modelId: "claude-opus-4-1", task: "summarisation", quality: "cheapest", requestsPerMonth: 3_000_000, batchableShare: 1 }),
    line({ modelId: "gpt-5-5", task: "rag", quality: "good_enough", repeatedPrefixShare: 0.8, batchableShare: 0.2, usesCaching: true }),
  ];

  it("lever savings sum exactly to current minus optimised, and none are negative", () => {
    for (const c of cases) {
      const r = analyseLine(c);
      const sum = r.levers.downgrade + r.levers.routing + r.levers.caching + r.levers.batch;
      near(r.currentMonthly - r.optimisedMonthly, sum, 1e-6);
      for (const v of Object.values(r.levers)) expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  it("prices caching on the recommended model, not on the one being replaced", () => {
    const l = line({ modelId: "claude-opus-4-1", quality: "good_enough", requestsPerMonth: 500_000, avgInputTokens: 6000, repeatedPrefixShare: 0.8 });
    const r = analyseLine(l);
    expect(r.targetModelId).not.toBe(l.modelId);
    // What caching would have been worth on the OLD model (Opus 4.1 cache read is $1.50/M vs $15 list)
    const oldModel = getModel(l.modelId);
    const naive = planCost([{ model: oldModel, share: 1 }], l, { cache: false, batch: false }).cost - planCost([{ model: oldModel, share: 1 }], l, { cache: true, batch: false }).cost;
    expect(r.levers.caching).toBeLessThan(naive * 0.1);
    // and the total can never exceed the cost of the recommended model with all discounts applied
    const target = getModel(r.targetModelId);
    expect(r.optimisedMonthly).toBeLessThanOrEqual(planCost([{ model: target, share: 1 }], l, { cache: true, batch: true }).cost + 1e-6);
  });

  it("applies the Meterline commit last, on what remains, and excludes it from self-serve savings", () => {
    const r = analyseLine(cases[0]!);
    near(r.committedSavings, r.optimisedMonthly * 0.2);
    near(r.committedMonthly, r.optimisedMonthly * 0.8);
    const rep = buildReport([cases[0]!]);
    near(rep.totals.selfServeSavingsMonthly, r.currentMonthly - r.optimisedMonthly);
    near(rep.totals.totalSavingsMonthly, rep.totals.selfServeSavingsMonthly + r.committedSavings);
  });
});

describe("honesty", () => {
  it("reports an already-efficient setup instead of inventing savings", () => {
    const rep = buildReport([line({ modelId: "groq-gpt-oss-20b", task: "classification", quality: "cheapest", requestsPerMonth: 20_000, avgInputTokens: 300, avgOutputTokens: 10, repeatedPrefixShare: 0 })]);
    expect(rep.alreadyEfficient).toBe(true);
    expect(rep.verdict).toBe("low");
    expect(rep.totals.selfServeSavingsMonthly).toBeLessThan(5);
  });

  it("flags a large workload as 'high' so Meterline is surfaced", () => {
    const rep = buildReport([line({ modelId: "gpt-5-5", requestsPerMonth: 2_000_000 })]);
    expect(rep.verdict).toBe("high");
  });

  it("returns the top three options at most, cheapest first", () => {
    const r = analyseLine(line());
    expect(r.options.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < r.options.length; i++) expect(r.options[i]!.monthlyCost).toBeGreaterThanOrEqual(r.options[i - 1]!.monthlyCost);
  });
});
