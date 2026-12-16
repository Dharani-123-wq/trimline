import type { Store } from "./store";

/** Anthropic Claude Haiku 5.5 list price, USD per 1M tokens (see PRICING_SOURCES.md). */
const HAIKU = { input: 0.1, output: 0.5 };

/** Hard ceiling. Anything above $5/day violates the brief, so the env var is clamped. */
export function dailyCapUsd(): number {
  const raw = Number(process.env.LLM_DAILY_CAP_USD ?? "2");
  if (!Number.isFinite(raw) || raw <= 0) return 2;
  return Math.min(raw, 5);
}

/**
 * Worst-case cost of one intake call: all of the prompt and tool schema (estimated generously)
 * plus the full output allowance. We reserve this BEFORE calling the model and never refund it,
 * so the cap can only be conservative.
 */
export function worstCaseCallUsd(descriptionChars: number, maxOutputTokens: number): number {
  const promptTokens = 2500 + Math.ceil(descriptionChars / 2);
  return (promptTokens * HAIKU.input + maxOutputTokens * HAIKU.output) / 1e6;
}

export function today(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export async function reserveLlmBudget(store: Store, usd: number): Promise<boolean> {
  try {
    return await store.reserveSpend(today(), usd, dailyCapUsd());
  } catch {
    return false; // can't prove we're under the cap, so don't spend
  }
}
