# PRICING_SOURCES.md

Every price used by the cost engine (`src/lib/catalog.ts`). USD per 1M tokens, standard tier, short context. Each model id below is checked by `tests/catalog.test.ts`, so a model cannot be added to the engine without appearing here.

Method: each official page was fetched or searched on **2026-12-16**. Where my tooling returned a stored copy of a page rather than a live render, the exact figure is still the one the official page showed; re-verify before launch (prices move weekly). Third-party sites were used only to find the official URL, never as the source of a number, except where flagged below.

## Known caveats (read these first)

- **Mistral Large 4** appears on docs.mistral.ai at $0.70 / $2.10, but third-party trackers report a launch promotion with a regular price of $1.36 / $4.18. Because I could not confirm which is list, Large 4 is **excluded**; Mistral Large 3 ($0.50 / $1.50, listed on docs.mistral.ai/models/pricing) is used instead. Mistral's batch discount is not published on that page, so the engine models Mistral as having **no batch API**.
- **Gemini 3.7 / 3.8 Flash** show introductory pricing through 2026-12-31 and double on 2027-01-01. They are excluded; Gemini 3.5 Flash and 3.1 Flash-Lite are used. Gemini 3.1 Pro is a **preview** model and is never recommended.
- **Groq** no longer lists Llama models publicly (enterprise / contact sales), so the open-weight line uses Qwen3.8 27B (preview), GPT-OSS 120B and GPT-OSS 20B. Token prices are from console.groq.com/docs/models. The 50% cached-input and 50% batch discounts, and the rule that they do not combine, come from Groq's caching and batch docs as summarised by third-party pages (flexprice.io, morphllm.com); I could not open the Groq docs pages directly. **Re-verify these two rules.**
- **OpenAI** cache pricing: the page shows both "cached input" and "cache writes" columns for some models. The engine uses the cached-input read price and assumes automatic (implicit) caching with no write premium. Batch is 50% off Standard for listed models.
- **DeepSeek** charges 2x during peak hours (Mon-Fri 01:00-04:00 and 06:00-10:00 UTC). Listed prices below are off-peak; the engine multiplies by 1 + 35/168 = 1.208 to blend peak. DeepSeek has two current models, so there is no separate "mid" model; Flash is classed `mid`.
- **Anthropic Haiku 5.5** is priced at 5x above 100K-token prompts; prompts are capped at 100K in the form for that reason. Claude 4.7+ tokenizers produce ~30% more tokens for the same text, which the engine does not model (token counts are assumed equal across providers).
- **Meterline commit discount**: 20% flat, an assumption given in the assignment brief, not a real price.

## Spot-check log (2026-12-18)

A second pass, one day after the first, re-fetched official pages and compared them with the catalog. Every figure below matched; nothing was changed.

| Model | Checked against | Result |
|---|---|---|
| Claude Haiku 5.5 ($0.10 / $0.50, cache read $0.01, 5m write $0.125) | platform.claude.com pricing page | Match. Page also shows batch at 50% and a 5x tier above 100K tokens (already capped in the form). |
| Claude Sonnet 5.5, Opus 5.5 | same page | Match ($2/$10 and $4/$20). |
| GPT-4o ($2.50 in, $1.25 cached, $10 out) | developers.openai.com pricing, via search-result copy (direct fetch was blocked) | Match. |
| Mistral Small 4 ($0.15 / $0.60), Ministral 3 3B ($0.10 / $0.10) | docs.mistral.ai/models/pricing | Match. |
| DeepSeek V4.1 Flash (off-peak $0.15 in, $0.003 cache hit, $0.60 out) | api-docs.deepseek.com pricing | Match. Peak is exactly 2x, as modelled. |
| Gemini 3.1 Flash-Lite ($0.25 / $1.50, cache read $0.025, storage $1.00 per M tokens per hour) | ai.google.dev pricing | Match. |

Not re-checked in this pass: the Groq rows and the Groq batch/cache rules flagged above. Those are still open.

## OpenAI

- `gpt-6-3-astra` (GPT-6.3 Astra): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.4, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6-2-sol` (GPT-6.2 Sol): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.1, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6-1-terra` (GPT-6.1 Terra): input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.05, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6-luna` (GPT-6 Luna): input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.01, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-5-5` (GPT-5.5; older generation, selectable as current only): input $5 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.5, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-5-4` (GPT-5.4; older generation, selectable as current only): input $2.5 / output $15 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.25, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-5-4-mini` (GPT-5.4 mini; older generation, selectable as current only): input $0.75 / output $4.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.075, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-4-1` (GPT-4.1; older generation, selectable as current only): input $2 / output $8 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.5, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-4o` (GPT-4o; older generation, selectable as current only): input $2.5 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $1.25, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-4o-mini` (GPT-4o mini; older generation, selectable as current only): input $0.15 / output $0.6 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.075, no write premium, assumed TTL 5 min; batch 50% off — https://developers.openai.com/api/docs/pricing — checked 2026-12-16

## Anthropic

- `claude-fable-5-2` (Claude Fable 5.2): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.2, cache write $10, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-5-5` (Claude Opus 5.5): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.2, cache write $5, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-5-5` (Claude Sonnet 5.5): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.1, cache write $2.5, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-5-5` (Claude Haiku 5.5): input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.01, cache write $0.125, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-4-6` (Claude Sonnet 4.6; older generation, selectable as current only): input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.3, cache write $3.75, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-4-1` (Claude Opus 4.1; older generation, selectable as current only): input $15 / output $75 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $1.5, cache write $18.75, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-4-5` (Claude Haiku 4.5; older generation, selectable as current only): input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.1, cache write $1.25, assumed TTL 5 min; batch 50% off — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google (Gemini)

- `gemini-3-1-pro-preview` (Gemini 3.1 Pro (preview); preview, never recommended): input $2 / output $12 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.2, no write premium, storage $4.5/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-3-5-flash` (Gemini 3.5 Flash): input $1.5 / output $9 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.15, no write premium, storage $1/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-3-1-flash-lite` (Gemini 3.1 Flash-Lite): input $0.25 / output $1.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.025, no write premium, storage $1/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2-5-pro` (Gemini 2.5 Pro; older generation, selectable as current only): input $1.25 / output $10 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.125, no write premium, storage $4.5/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2-5-flash` (Gemini 2.5 Flash; older generation, selectable as current only): input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.03, no write premium, storage $1/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2-5-flash-lite` (Gemini 2.5 Flash-Lite; older generation, selectable as current only): input $0.1 / output $0.4 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.01, no write premium, storage $1/1M tokens/hour, assumed TTL 60 min; batch 50% off — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral

- `mistral-large-3` (Mistral Large 3): input $0.5 / output $1.5 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.05, no write premium, assumed TTL 5 min; no batch discount modelled — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- `mistral-medium-3-5` (Mistral Medium 3.5): input $1.5 / output $7.5 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.15, no write premium, assumed TTL 5 min; no batch discount modelled — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- `mistral-small-4` (Mistral Small 4): input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.015, no write premium, assumed TTL 5 min; no batch discount modelled — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- `ministral-3-3b` (Ministral 3 3B): input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.01, no write premium, assumed TTL 5 min; no batch discount modelled — https://docs.mistral.ai/models/pricing — checked 2026-12-16

## DeepSeek

- `deepseek-v4-pro` (DeepSeek V4 Pro): input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.022, no write premium, assumed TTL 60 min; no batch discount modelled — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-v4-1-flash` (DeepSeek V4.1 Flash): input $0.15 / output $0.6 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
  - Prompt caching and batch: cache read $0.003, no write premium, assumed TTL 60 min; no batch discount modelled — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

## Open-weight on Groq

- `groq-qwen3-8-27b` (Qwen3.8 27B (Groq, preview); preview, never recommended): input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching and batch: no prompt caching modelled; batch 50% off (does not combine with caching) — https://console.groq.com/docs/models — checked 2026-12-16
- `groq-gpt-oss-120b` (GPT-OSS 120B (Groq)): input $0.15 / output $0.6 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching and batch: cache read $0.075, no write premium, assumed TTL 120 min; batch 50% off (does not combine with caching) — https://console.groq.com/docs/models — checked 2026-12-16
- `groq-gpt-oss-20b` (GPT-OSS 20B (Groq)): input $0.075 / output $0.3 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching and batch: cache read $0.0375, no write premium, assumed TTL 120 min; batch 50% off (does not combine with caching) — https://console.groq.com/docs/models — checked 2026-12-16
