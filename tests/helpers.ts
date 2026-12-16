import type { WorkloadLine } from "@/lib/types";

export function line(over: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "t1",
    label: "test",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    avgInputTokens: 2000,
    avgOutputTokens: 300,
    task: "chat",
    quality: "good_enough",
    repeatedPrefixShare: 0.5,
    batchableShare: 0,
    usesCaching: false,
    usesBatch: false,
    ...over,
  };
}
