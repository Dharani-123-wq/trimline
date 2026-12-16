import type { ModelPrice, WorkloadLine } from "../types";

export const MINUTES_PER_MONTH = 43_800;
export const HOURS_PER_MONTH = 730;
/** Even on steady traffic some requests miss: cold starts, evictions, prefix drift. */
export const MAX_CACHE_HIT_RATE = 0.9;
/** Providers only cache prefixes above roughly this size. */
export const MIN_CACHE_PREFIX_TOKENS = 1024;
/** Meterline's committed-capacity discount, applied last to what is left after the other levers. */
export const COMMIT_DISCOUNT = 0.2;

export interface Treatment {
  cache: boolean;
  batch: boolean;
}

export interface PlanEntry {
  model: ModelPrice;
  /** share of requests, 0..1 */
  share: number;
}

export interface EntryCost {
  cost: number;
  cacheUsed: boolean;
}

/**
 * Probability that a request finds a warm cache entry, assuming requests arrive evenly (Poisson):
 * 1 - exp(-ttl * rate), capped. Low-volume lines get little benefit, which is the honest answer.
 */
export function cacheHitRate(model: ModelPrice, requestsPerMonth: number): number {
  if (model.cacheReadPerM === undefined || requestsPerMonth <= 0) return 0;
  const ttl = model.cacheTtlMin ?? 5;
  const perMinute = requestsPerMonth / MINUTES_PER_MONTH;
  return Math.min(MAX_CACHE_HIT_RATE, 1 - Math.exp(-ttl * perMinute));
}

export function prefixTokens(line: WorkloadLine): number {
  return line.avgInputTokens * line.repeatedPrefixShare;
}

export function isCacheable(model: ModelPrice, line: WorkloadLine): boolean {
  return model.cacheReadPerM !== undefined && prefixTokens(line) >= MIN_CACHE_PREFIX_TOKENS;
}

interface RequestCosts {
  uncached: number;
  cached: number;
}

/** USD for one synchronous request. */
function requestCosts(model: ModelPrice, line: WorkloadLine, hit: number): RequestCosts {
  const mult = model.priceMultiplier ?? 1;
  const inTok = line.avgInputTokens;
  const prefix = prefixTokens(line);
  const rest = inTok - prefix;
  const out = line.avgOutputTokens * model.outputPerM;
  const uncached = ((inTok * model.inputPerM) + out) / 1e6 * mult;
  const read = model.cacheReadPerM ?? model.inputPerM;
  const write = model.cacheWritePerM ?? model.inputPerM;
  const cached =
    ((rest * model.inputPerM) + prefix * (hit * read + (1 - hit) * write) + out) / 1e6 * mult;
  return { uncached, cached };
}

/** Monthly USD for one model serving `entry.share` of the line's traffic under a treatment. */
export function entryCost(entry: PlanEntry, line: WorkloadLine, t: Treatment): EntryCost {
  const { model } = entry;
  const requests = line.requestsPerMonth * entry.share;
  if (requests <= 0) return { cost: 0, cacheUsed: false };

  const batchShare = t.batch && model.batchDiscount !== undefined ? line.batchableShare : 0;
  const keep = model.batchDiscount !== undefined ? 1 - model.batchDiscount : 1;
  const hit = cacheHitRate(model, requests);
  const rc = requestCosts(model, line, hit);

  const plain = requests * ((1 - batchShare) * rc.uncached + batchShare * keep * rc.uncached);
  if (!t.cache || !isCacheable(model, line)) return { cost: plain, cacheUsed: false };

  const batchCached = model.batchStacksWithCache
    ? keep * rc.cached
    : Math.min(rc.cached, keep * rc.uncached); // discounts do not combine: use the better one
  const storage = model.cacheStoragePerMHour
    ? (prefixTokens(line) / 1e6) * model.cacheStoragePerMHour * HOURS_PER_MONTH
    : 0;
  const withCache = requests * ((1 - batchShare) * rc.cached + batchShare * batchCached) + storage;

  return withCache < plain ? { cost: withCache, cacheUsed: true } : { cost: plain, cacheUsed: false };
}

export interface PlanCost {
  cost: number;
  cacheUsed: boolean;
}

export function planCost(plan: PlanEntry[], line: WorkloadLine, t: Treatment): PlanCost {
  let cost = 0;
  let cacheUsed = false;
  for (const entry of plan) {
    const e = entryCost(entry, line, t);
    cost += e.cost;
    cacheUsed = cacheUsed || e.cacheUsed;
  }
  return { cost, cacheUsed };
}

/** Monthly cost of the classifier call that decides the route, paid on every request. */
export function routerOverhead(router: ModelPrice, line: WorkloadLine, tokens: { input: number; output: number }): number {
  const mult = router.priceMultiplier ?? 1;
  return (line.requestsPerMonth * (tokens.input * router.inputPerM + tokens.output * router.outputPerM)) / 1e6 * mult;
}
