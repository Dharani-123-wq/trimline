import type { ModelPrice, ProviderId } from "./types";

/**
 * Every number in this file must also appear in PRICING_SOURCES.md with its URL and check date.
 * A test (tests/catalog.test.ts) fails if a model id here is missing from that file.
 * Prices: USD per 1M tokens, standard tier, short context.
 */
const CHECKED = "2026-12-16";

const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const GOOGLE_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/models/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_URL = "https://console.groq.com/docs/models";

/** DeepSeek charges 2x during peak hours (Mon-Fri 01-04 and 06-10 UTC = 35h of 168h = 20.83% of the week). */
const DEEPSEEK_BLEND = 1 + 35 / 168;

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Open-weight on Groq",
};

const base = { batchStacksWithCache: true, checked: CHECKED } as const;

export const CATALOG: ModelPrice[] = [
  // ---------------- Anthropic ----------------
  { ...base, id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", class: "flagship",
    inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.2, cacheWritePerM: 10, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", class: "flagship",
    inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: 5, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", class: "mid",
    inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", class: "small",
    inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-sonnet-4-6", provider: "anthropic", name: "Claude Sonnet 4.6", class: "mid", legacy: true,
    inputPerM: 3, outputPerM: 15, cacheReadPerM: 0.3, cacheWritePerM: 3.75, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-opus-4-1", provider: "anthropic", name: "Claude Opus 4.1", class: "flagship", legacy: true,
    inputPerM: 15, outputPerM: 75, cacheReadPerM: 1.5, cacheWritePerM: 18.75, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },
  { ...base, id: "claude-haiku-4-5", provider: "anthropic", name: "Claude Haiku 4.5", class: "small", legacy: true,
    inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.1, cacheWritePerM: 1.25, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: ANTHROPIC_URL },

  // ---------------- OpenAI ----------------
  { ...base, id: "gpt-6-3-astra", provider: "openai", name: "GPT-6.3 Astra", class: "flagship",
    inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-6-2-sol", provider: "openai", name: "GPT-6.2 Sol", class: "mid",
    inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-6-1-terra", provider: "openai", name: "GPT-6.1 Terra", class: "mid",
    inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", class: "small",
    inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-5-5", provider: "openai", name: "GPT-5.5", class: "flagship", legacy: true,
    inputPerM: 5, outputPerM: 30, cacheReadPerM: 0.5, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-5-4", provider: "openai", name: "GPT-5.4", class: "flagship", legacy: true,
    inputPerM: 2.5, outputPerM: 15, cacheReadPerM: 0.25, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-5-4-mini", provider: "openai", name: "GPT-5.4 mini", class: "mid", legacy: true,
    inputPerM: 0.75, outputPerM: 4.5, cacheReadPerM: 0.075, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },
  { ...base, id: "gpt-4-1", provider: "openai", name: "GPT-4.1", class: "flagship", legacy: true,
    inputPerM: 2, outputPerM: 8, cacheReadPerM: 0.5, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL,
    tierOverrides: { chat: 2, summarisation: 2, rag: 2, code: 2, agentic: 3 } },
  { ...base, id: "gpt-4o", provider: "openai", name: "GPT-4o", class: "flagship", legacy: true,
    inputPerM: 2.5, outputPerM: 10, cacheReadPerM: 1.25, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL,
    tierOverrides: { chat: 2, summarisation: 2, rag: 2, code: 3, agentic: 3 } },
  { ...base, id: "gpt-4o-mini", provider: "openai", name: "GPT-4o mini", class: "small", legacy: true,
    inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.075, cacheTtlMin: 5, batchDiscount: 0.5, sourceUrl: OPENAI_URL },

  // ---------------- Google ----------------
  { ...base, id: "gemini-3-1-pro-preview", provider: "google", name: "Gemini 3.1 Pro (preview)", class: "flagship", preview: true,
    inputPerM: 2, outputPerM: 12, cacheReadPerM: 0.2, cacheStoragePerMHour: 4.5, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },
  { ...base, id: "gemini-3-5-flash", provider: "google", name: "Gemini 3.5 Flash", class: "mid",
    inputPerM: 1.5, outputPerM: 9, cacheReadPerM: 0.15, cacheStoragePerMHour: 1, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },
  { ...base, id: "gemini-3-1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", class: "small",
    inputPerM: 0.25, outputPerM: 1.5, cacheReadPerM: 0.025, cacheStoragePerMHour: 1, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },
  { ...base, id: "gemini-2-5-pro", provider: "google", name: "Gemini 2.5 Pro", class: "flagship", legacy: true,
    inputPerM: 1.25, outputPerM: 10, cacheReadPerM: 0.125, cacheStoragePerMHour: 4.5, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },
  { ...base, id: "gemini-2-5-flash", provider: "google", name: "Gemini 2.5 Flash", class: "mid", legacy: true,
    inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03, cacheStoragePerMHour: 1, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },
  { ...base, id: "gemini-2-5-flash-lite", provider: "google", name: "Gemini 2.5 Flash-Lite", class: "small", legacy: true,
    inputPerM: 0.1, outputPerM: 0.4, cacheReadPerM: 0.01, cacheStoragePerMHour: 1, cacheTtlMin: 60, batchDiscount: 0.5, sourceUrl: GOOGLE_URL },

  // ---------------- Mistral (no published batch discount; modelled as unavailable) ----------------
  { ...base, id: "mistral-large-3", provider: "mistral", name: "Mistral Large 3", class: "flagship",
    inputPerM: 0.5, outputPerM: 1.5, cacheReadPerM: 0.05, cacheTtlMin: 5, sourceUrl: MISTRAL_URL },
  { ...base, id: "mistral-medium-3-5", provider: "mistral", name: "Mistral Medium 3.5", class: "flagship",
    inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.15, cacheTtlMin: 5, sourceUrl: MISTRAL_URL },
  { ...base, id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", class: "mid",
    inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.015, cacheTtlMin: 5, sourceUrl: MISTRAL_URL },
  { ...base, id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 3B", class: "small",
    inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: 0.01, cacheTtlMin: 5, sourceUrl: MISTRAL_URL },

  // ---------------- DeepSeek (automatic disk cache; peak/off-peak blended) ----------------
  { ...base, id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", class: "flagship",
    inputPerM: 0.66, outputPerM: 1.98, cacheReadPerM: 0.022, cacheTtlMin: 60, priceMultiplier: DEEPSEEK_BLEND, sourceUrl: DEEPSEEK_URL },
  { ...base, id: "deepseek-v4-1-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", class: "mid",
    inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.003, cacheTtlMin: 60, priceMultiplier: DEEPSEEK_BLEND, sourceUrl: DEEPSEEK_URL },

  // ---------------- Open-weight on Groq (batch and cache discounts do not stack) ----------------
  { ...base, id: "groq-qwen3-8-27b", provider: "groq", name: "Qwen3.8 27B (Groq, preview)", class: "flagship", preview: true,
    inputPerM: 0.8, outputPerM: 4, batchDiscount: 0.5, batchStacksWithCache: false, sourceUrl: GROQ_URL },
  { ...base, id: "groq-gpt-oss-120b", provider: "groq", name: "GPT-OSS 120B (Groq)", class: "mid",
    inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.075, cacheTtlMin: 120, batchDiscount: 0.5, batchStacksWithCache: false, sourceUrl: GROQ_URL },
  { ...base, id: "groq-gpt-oss-20b", provider: "groq", name: "GPT-OSS 20B (Groq)", class: "small",
    inputPerM: 0.075, outputPerM: 0.3, cacheReadPerM: 0.0375, cacheTtlMin: 120, batchDiscount: 0.5, batchStacksWithCache: false, sourceUrl: GROQ_URL },
];

const BY_ID = new Map(CATALOG.map((m) => [m.id, m]));

export const MODEL_IDS = CATALOG.map((m) => m.id) as [string, ...string[]];

export function getModel(id: string): ModelPrice {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}

export function hasModel(id: string): boolean {
  return BY_ID.has(id);
}

export function isRecommendable(m: ModelPrice): boolean {
  return !m.preview && !m.legacy;
}

export const PRICING_CHECKED_ON = CHECKED;
