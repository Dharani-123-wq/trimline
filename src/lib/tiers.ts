import type { ModelClass, ModelPrice, Quality, TaskType, Tier } from "./types";

/**
 * Quality tiers: 1 = frontier, 2 = strong, 3 = efficient.
 * The class-level placements and their evidence live in MODEL_TIERS.md; this file is the executable copy.
 */
export const CLASS_TIERS: Record<TaskType, Record<ModelClass, Tier>> = {
  chat: { flagship: 1, mid: 2, small: 3 },
  classification: { flagship: 1, mid: 1, small: 2 },
  summarisation: { flagship: 1, mid: 2, small: 3 },
  rag: { flagship: 1, mid: 2, small: 3 },
  code: { flagship: 1, mid: 2, small: 3 },
  agentic: { flagship: 1, mid: 2, small: 3 },
};

/** Lowest acceptable tier (highest number) per task and stated quality requirement. */
export const REQUIRED_TIER: Record<TaskType, Record<Quality, Tier>> = {
  chat: { frontier: 1, good_enough: 2, cheapest: 3 },
  classification: { frontier: 1, good_enough: 2, cheapest: 3 },
  summarisation: { frontier: 1, good_enough: 2, cheapest: 3 },
  rag: { frontier: 1, good_enough: 2, cheapest: 2 },
  code: { frontier: 1, good_enough: 2, cheapest: 2 },
  agentic: { frontier: 1, good_enough: 2, cheapest: 2 },
};

export function tierFor(model: ModelPrice, task: TaskType): Tier {
  return model.tierOverrides?.[task] ?? CLASS_TIERS[task][model.class];
}

export function meetsRequirement(model: ModelPrice, task: TaskType, quality: Quality): boolean {
  return tierFor(model, task) <= REQUIRED_TIER[task][quality];
}

export const TIER_LABEL: Record<Tier, string> = { 1: "Frontier", 2: "Strong", 3: "Efficient" };

/**
 * Assumed share of requests that are "easy" enough to send to a small model, by task.
 * Rationale is in ARCHITECTURE.md ("Routing assumptions").
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  chat: 0.4,
  classification: 0,
  summarisation: 0.3,
  rag: 0.25,
  code: 0.2,
  agentic: 0.1,
};

export const ROUTING_QUALITY_FACTOR: Record<Quality, number> = {
  frontier: 0.5,
  good_enough: 1,
  cheapest: 0,
};

/** Tokens of a cheap classifier call that decides the route, charged on every request. */
export const ROUTER_CLASSIFIER_TOKENS = { input: 300, output: 10 } as const;
