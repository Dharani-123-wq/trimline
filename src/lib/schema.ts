import { z } from "zod";
import { hasModel, MODEL_IDS } from "./catalog";
import { QUALITY_LEVELS, TASK_TYPES } from "./types";

export const LIMITS = {
  maxLines: 8,
  maxRequests: 10_000_000_000,
  maxInputTokens: 100_000,
  maxOutputTokens: 32_000,
  maxLabel: 60,
  maxDescription: 1_200,
} as const;

export const LineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().max(LIMITS.maxLabel),
  modelId: z.string().refine(hasModel, "Unknown model"),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequests),
  avgInputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  avgOutputTokens: z.number().int().min(1).max(LIMITS.maxOutputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  usesCaching: z.boolean(),
  usesBatch: z.boolean(),
});

export const WorkloadSchema = z.object({
  lines: z.array(LineSchema).min(1).max(LIMITS.maxLines),
});

export type WorkloadInput = z.infer<typeof WorkloadSchema>;

export { MODEL_IDS };

export const SPEND_BANDS = ["under_500", "500_2k", "2k_10k", "10k_50k", "over_50k"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_500: "Under $500 / month",
  "500_2k": "$500 – $2,000",
  "2k_10k": "$2,000 – $10,000",
  "10k_50k": "$10,000 – $50,000",
  over_50k: "Over $50,000",
};
