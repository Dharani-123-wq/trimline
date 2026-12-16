import { describe, expect, it } from "vitest";
import { dailyCapUsd, worstCaseCallUsd } from "@/lib/server/spend";
import { isReportId, newReportId, readJson } from "@/lib/server/guard";
import { WorkloadSchema } from "@/lib/schema";
import { line } from "./helpers";

describe("cost safety", () => {
  it("clamps the daily LLM cap to $5 even if the env var asks for more", () => {
    process.env.LLM_DAILY_CAP_USD = "500";
    expect(dailyCapUsd()).toBe(5);
    process.env.LLM_DAILY_CAP_USD = "garbage";
    expect(dailyCapUsd()).toBe(2);
    delete process.env.LLM_DAILY_CAP_USD;
  });

  it("worst-case spend per call is tiny, so the cap bounds total calls", () => {
    const perCall = worstCaseCallUsd(1200, 1200);
    expect(perCall).toBeLessThan(0.002);
    expect(5 / perCall).toBeGreaterThan(1000);
  });
});

describe("input guards", () => {
  it("generates ids that pass the id check and rejects junk", () => {
    expect(isReportId(newReportId())).toBe(true);
    expect(isReportId("../etc/passwd")).toBe(false);
    expect(isReportId("short")).toBe(false);
  });

  it("rejects oversized and malformed JSON bodies", async () => {
    const big = new Request("http://x", { method: "POST", body: JSON.stringify({ a: "x".repeat(5000) }) });
    expect(await readJson(big, 1000)).toBeNull();
    expect(await readJson(new Request("http://x", { method: "POST", body: "{nope" }), 1000)).toBeNull();
  });

  it("workload schema rejects unknown models, zero requests and too many lines", () => {
    expect(WorkloadSchema.safeParse({ lines: [line({ modelId: "nope" })] }).success).toBe(false);
    expect(WorkloadSchema.safeParse({ lines: [line({ requestsPerMonth: 0 })] }).success).toBe(false);
    expect(WorkloadSchema.safeParse({ lines: Array(9).fill(line()) }).success).toBe(false);
    expect(WorkloadSchema.safeParse({ lines: [line()] }).success).toBe(true);
  });
});
