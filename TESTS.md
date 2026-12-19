# TESTS.md

Run everything: `npm test` (Vitest). Full gate used by CI: `npm run check` (lint, type-check, tests). **54 tests in 4 files**, all passing at the time of writing.

| File | Tests | What it covers |
|---|---|---|
| `tests/cost-engine.test.ts` | 19 | The cost engine (below) |
| `tests/intake-validation.test.ts` | 25 | LLM output validation, fallback, Gemini option, provider choice, vague-input rejection, model-name honesty |
| `tests/catalog.test.ts` | 4 | Every price and tier placement is documented |
| `tests/api-guards.test.ts` | 6 | Spend cap, ids, body limits, input schema, limiter error vs "limited" |

## Cost engine (`tests/cost-engine.test.ts`)

- **current cost matches hand-computed list-price spend**: 100k requests × (2,000 in × $2.50 + 300 out × $10) per 1M = $800.
- **DeepSeek peak/off-peak blend** is applied to every token price.
- **Downgrade respects quality tiers**: never below the "frontier" bar; moves a legacy flagship down when "good enough" is fine; never recommends preview or older models; flags a current model already below the stated bar and does not invent a swap saving.
- **Prompt caching**: uses the provider's real read and write prices (Anthropic Sonnet 5.5, hand-computed); zero saving when the prefix is under the minimum; near-zero hit rate at very low volume; zero when the user already caches.
- **Batch pricing**: discounts only the batchable share; no discount where the provider has no batch API (Mistral); on Groq batch and cache do not stack, so it takes the cheaper of the two.
- **Levers do not double-count (the required proof)**:
  - lever savings sum exactly to current − optimised for three different workloads, and none is negative;
  - caching is priced on the *recommended* model: for an Opus 4.1 → cheaper-model case, the caching saving is under 10% of what caching would have saved on the model being dropped, and the final cost never exceeds the recommended model with every discount applied;
  - the Meterline commit is applied last, on the remainder, and excluded from self-serve savings.
- **Honesty**: an already-efficient setup reports `alreadyEfficient` and a "low" verdict with under $5 of savings; a large workload is flagged "high"; options are at most three, cheapest first.

## LLM output validation (`tests/intake-validation.test.ts`)

- accepts a well-formed extraction; rejects an unknown model id; rejects negative, fractional, oversized and out-of-range values; rejects missing `inferred` flags; rejects empty and oversized line lists;
- extraction success path returns validated lines and token usage;
- **fallback**: schema-invalid output → `invalid`; no tool call → `invalid`; HTTP 500 → `upstream`; hung request → `timeout`;
- the system prompt lists every catalog id, so the model cannot be offered a stale one.

## Traceability and safety

- `tests/catalog.test.ts`: every model id in the engine appears in `PRICING_SOURCES.md` with its URL and in `MODEL_TIERS.md`; all six providers are present; prices are sane (output ≥ input, cache read < input).
- `tests/api-guards.test.ts`: the daily LLM cap is clamped to $5 even if the env var says 500; worst-case cost per call is under $0.002 (so a $5 cap bounds the call count); report ids are validated against path tricks; oversized or malformed JSON bodies are rejected; the workload schema rejects unknown models, zero requests and more than 8 lines.

## Not covered by automated tests (honest list)

The React components, the Supabase store (needs a live project), the Resend call, and the live LLM call. They were exercised manually against the production build (report creation, share page, OG image, lead capture, rate limit, 404, fallback with no key); see BUILD_LOG.md.
