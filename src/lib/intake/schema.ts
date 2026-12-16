import { z } from "zod";
import { MODEL_IDS } from "../catalog";
import { LIMITS } from "../schema";
import { QUALITY_LEVELS, TASK_TYPES } from "../types";

/** For every field: true = the model guessed it from context, false = the user stated it. */
export const InferredSchema = z.object({
  modelId: z.boolean(),
  requestsPerMonth: z.boolean(),
  avgInputTokens: z.boolean(),
  avgOutputTokens: z.boolean(),
  task: z.boolean(),
  quality: z.boolean(),
  repeatedPrefixShare: z.boolean(),
  batchableShare: z.boolean(),
});

export const IntakeLineSchema = z.object({
  label: z.string().max(LIMITS.maxLabel),
  modelId: z.enum(MODEL_IDS),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequests),
  avgInputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  avgOutputTokens: z.number().int().min(1).max(LIMITS.maxOutputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferred: InferredSchema,
});

export const IntakeResultSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(LIMITS.maxLines),
  notes: z.string().max(500),
});

export type IntakeLine = z.infer<typeof IntakeLineSchema>;
export type IntakeResult = z.infer<typeof IntakeResultSchema>;

export function intakeJsonSchema(): Record<string, unknown> {
  const js = z.toJSONSchema(IntakeResultSchema) as Record<string, unknown>;
  delete js["$schema"];
  return js;
}
