export const TASK_TYPES = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_LEVELS = ["frontier", "good_enough", "cheapest"] as const;
export type Quality = (typeof QUALITY_LEVELS)[number];

export const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export type ModelClass = "flagship" | "mid" | "small";
/** 1 = frontier, 2 = strong, 3 = efficient. Lower is better. */
export type Tier = 1 | 2 | 3;

export interface ModelPrice {
  id: string;
  provider: ProviderId;
  name: string;
  class: ModelClass;
  /** USD per 1M tokens, list price, short context */
  inputPerM: number;
  outputPerM: number;
  /** USD per 1M cached-prefix tokens read */
  cacheReadPerM?: number;
  /** USD per 1M tokens to write the cache; undefined = no write premium (implicit caching) */
  cacheWritePerM?: number;
  /** USD per 1M cached tokens per hour of storage (Gemini explicit caching) */
  cacheStoragePerMHour?: number;
  /** Minutes a cache entry survives without a hit */
  cacheTtlMin?: number;
  /** Fraction off for batch (0.5 = 50% off). undefined = no batch API */
  batchDiscount?: number;
  /** Whether the batch discount multiplies with cache pricing */
  batchStacksWithCache: boolean;
  /** Blended multiplier for peak/off-peak pricing (DeepSeek) */
  priceMultiplier?: number;
  /** Excluded from recommendations (still selectable as "current") */
  preview?: boolean;
  legacy?: boolean;
  tierOverrides?: Partial<Record<TaskType, Tier>>;
  sourceUrl: string;
  checked: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  task: TaskType;
  quality: Quality;
  /** 0..1 share of input tokens that is a repeated prefix */
  repeatedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24h */
  batchableShare: number;
  usesCaching: boolean;
  usesBatch: boolean;
}

export type LeverName = "downgrade" | "routing" | "caching" | "batch";

export interface ModelOption {
  modelId: string;
  name: string;
  provider: ProviderId;
  tier: Tier;
  inputPerM: number;
  outputPerM: number;
  /** monthly cost after caching + batch, before routing and Meterline commit */
  monthlyCost: number;
  savingsVsCurrent: number;
  tradeoff: string;
  isCurrent: boolean;
  isTarget: boolean;
}

export type LineStatus = "optimised" | "efficient" | "below_bar";

export interface LineResult {
  line: WorkloadLine;
  currentMonthly: number;
  /** self-serve optimised cost (levers 1-4) */
  optimisedMonthly: number;
  /** after Meterline's flat commit discount */
  committedMonthly: number;
  levers: Record<LeverName, number>;
  committedSavings: number;
  targetModelId: string;
  routing: null | { routerModelId: string; share: number; overheadMonthly: number };
  cachingApplied: boolean;
  batchApplied: boolean;
  status: LineStatus;
  reason: string;
  options: ModelOption[];
}

export interface ReportTotals {
  currentMonthly: number;
  optimisedMonthly: number;
  committedMonthly: number;
  selfServeSavingsMonthly: number;
  committedSavingsMonthly: number;
  totalSavingsMonthly: number;
  selfServeSavingsAnnual: number;
  totalSavingsAnnual: number;
  levers: Record<LeverName | "committed", number>;
}

export type Verdict = "high" | "medium" | "low";

export interface Report {
  version: 1;
  pricingCheckedOn: string;
  lines: LineResult[];
  totals: ReportTotals;
  verdict: Verdict;
  alreadyEfficient: boolean;
  headline: string;
}
