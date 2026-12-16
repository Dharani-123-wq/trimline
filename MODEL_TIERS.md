# MODEL_TIERS.md

Quality tiers per task type. **1 = frontier, 2 = strong, 3 = efficient.** The executable copy is `src/lib/tiers.ts`; `tests/catalog.test.ts` checks every model is listed here.

## Honest note on evidence

Placements are made at the level of *model class* (flagship / mid / small) from each provider's own positioning in its model documentation, cross-checked against public leaderboards that rank classes consistently. I did **not** pull a per-model benchmark score for every model in the catalog, and I am not going to invent scores. Before launch, open the leaderboards below, and for any model where its score contradicts its class placement, add an entry to `tierOverrides` in `catalog.ts` (the engine already supports this) and record it in "Where judgment was used".

## Evidence sources

| Task | Public benchmark / leaderboard to check placements against |
|---|---|
| chat | LMArena text leaderboard — https://lmarena.ai/leaderboard |
| classification / extraction | Artificial Analysis quality index, instruction-following evals — https://artificialanalysis.ai/leaderboards/models |
| summarisation | Artificial Analysis quality index — https://artificialanalysis.ai/leaderboards/models |
| RAG / Q&A | Artificial Analysis long-context and knowledge evals — https://artificialanalysis.ai/leaderboards/models |
| code generation | SWE-bench — https://www.swebench.com and LMArena WebDev — https://lmarena.ai/leaderboard |
| agentic / multi-step | Berkeley Function-Calling Leaderboard — https://gorilla.cs.berkeley.edu/leaderboard.html |
| class positioning (all tasks) | Anthropic https://platform.claude.com/docs/en/about-claude/models/overview · OpenAI https://developers.openai.com/api/docs/models · Google https://ai.google.dev/gemini-api/docs/models · Mistral https://docs.mistral.ai/getting-started/models · DeepSeek https://api-docs.deepseek.com/quick_start/pricing · Groq https://console.groq.com/docs/models |

## Class tiers per task

| Task | flagship | mid | small |
|---|---|---|---|
| chat | 1 | 2 | 3 |
| classification | 1 | 1 | 2 |
| summarisation | 1 | 2 | 3 |
| code | 1 | 2 | 3 |
| rag | 1 | 2 | 3 |
| agentic | 1 | 2 | 3 |

## Required tier by stated quality bar

A model qualifies if its tier number is **at most** the value shown.

| Task | must stay frontier | good enough | cheapest that works |
|---|---|---|---|
| chat | 1 | 2 | 3 |
| classification | 1 | 2 | 3 |
| summarisation | 1 | 2 | 3 |
| code | 1 | 2 | 2 |
| rag | 1 | 2 | 2 |
| agentic | 1 | 2 | 2 |

Why these cut-offs: classification and extraction are where small models match large ones, so even "frontier" accepts mid-class models and "good enough" accepts small ones. RAG, code and agentic work degrade fastest on small models (grounding errors, broken tool calls, subtle bugs), so "cheapest that works" is held at tier 2 for them.

## Per-model placement

Source for every row: the provider's model documentation (class positioning) plus the leaderboards above. Columns are the tier for chat / classification / summarisation / RAG / code / agentic.

| Model id | Class | Tiers (chat, class., summ., RAG, code, agentic) | Provider docs (class evidence) | Note |
|---|---|---|---|---|
| `claude-fable-5-2` | flagship | 1, 1, 1, 1, 1, 1 | https://platform.claude.com/docs/en/about-claude/models/overview |  |
| `claude-opus-5-5` | flagship | 1, 1, 1, 1, 1, 1 | https://platform.claude.com/docs/en/about-claude/models/overview |  |
| `claude-sonnet-5-5` | mid | 2, 1, 2, 2, 2, 2 | https://platform.claude.com/docs/en/about-claude/models/overview |  |
| `claude-haiku-5-5` | small | 3, 2, 3, 3, 3, 3 | https://platform.claude.com/docs/en/about-claude/models/overview |  |
| `claude-sonnet-4-6` | mid | 2, 1, 2, 2, 2, 2 | https://platform.claude.com/docs/en/about-claude/models/overview | Older generation: selectable as current only |
| `claude-opus-4-1` | flagship | 1, 1, 1, 1, 1, 1 | https://platform.claude.com/docs/en/about-claude/models/overview | Older generation: selectable as current only |
| `claude-haiku-4-5` | small | 3, 2, 3, 3, 3, 3 | https://platform.claude.com/docs/en/about-claude/models/overview | Older generation: selectable as current only |
| `gpt-6-3-astra` | flagship | 1, 1, 1, 1, 1, 1 | https://developers.openai.com/api/docs/models |  |
| `gpt-6-2-sol` | mid | 2, 1, 2, 2, 2, 2 | https://developers.openai.com/api/docs/models |  |
| `gpt-6-1-terra` | mid | 2, 1, 2, 2, 2, 2 | https://developers.openai.com/api/docs/models |  |
| `gpt-6-luna` | small | 3, 2, 3, 3, 3, 3 | https://developers.openai.com/api/docs/models |  |
| `gpt-5-5` | flagship | 1, 1, 1, 1, 1, 1 | https://developers.openai.com/api/docs/models | Older generation: selectable as current only |
| `gpt-5-4` | flagship | 1, 1, 1, 1, 1, 1 | https://developers.openai.com/api/docs/models | Older generation: selectable as current only |
| `gpt-5-4-mini` | mid | 2, 1, 2, 2, 2, 2 | https://developers.openai.com/api/docs/models | Older generation: selectable as current only |
| `gpt-4-1` | flagship | 2, 1, 2, 2, 2, 3 | https://developers.openai.com/api/docs/models | Per-task override (older generation, placed below its class on code/agentic) |
| `gpt-4o` | flagship | 2, 1, 2, 2, 3, 3 | https://developers.openai.com/api/docs/models | Per-task override (older generation, placed below its class on code/agentic) |
| `gpt-4o-mini` | small | 3, 2, 3, 3, 3, 3 | https://developers.openai.com/api/docs/models | Older generation: selectable as current only |
| `gemini-3-1-pro-preview` | flagship | 1, 1, 1, 1, 1, 1 | https://ai.google.dev/gemini-api/docs/models | Preview: never recommended |
| `gemini-3-5-flash` | mid | 2, 1, 2, 2, 2, 2 | https://ai.google.dev/gemini-api/docs/models |  |
| `gemini-3-1-flash-lite` | small | 3, 2, 3, 3, 3, 3 | https://ai.google.dev/gemini-api/docs/models |  |
| `gemini-2-5-pro` | flagship | 1, 1, 1, 1, 1, 1 | https://ai.google.dev/gemini-api/docs/models | Older generation: selectable as current only |
| `gemini-2-5-flash` | mid | 2, 1, 2, 2, 2, 2 | https://ai.google.dev/gemini-api/docs/models | Older generation: selectable as current only |
| `gemini-2-5-flash-lite` | small | 3, 2, 3, 3, 3, 3 | https://ai.google.dev/gemini-api/docs/models | Older generation: selectable as current only |
| `mistral-large-3` | flagship | 1, 1, 1, 1, 1, 1 | https://docs.mistral.ai/getting-started/models |  |
| `mistral-medium-3-5` | flagship | 1, 1, 1, 1, 1, 1 | https://docs.mistral.ai/getting-started/models |  |
| `mistral-small-4` | mid | 2, 1, 2, 2, 2, 2 | https://docs.mistral.ai/getting-started/models |  |
| `ministral-3-3b` | small | 3, 2, 3, 3, 3, 3 | https://docs.mistral.ai/getting-started/models |  |
| `deepseek-v4-pro` | flagship | 1, 1, 1, 1, 1, 1 | https://api-docs.deepseek.com/quick_start/pricing |  |
| `deepseek-v4-1-flash` | mid | 2, 1, 2, 2, 2, 2 | https://api-docs.deepseek.com/quick_start/pricing |  |
| `groq-qwen3-8-27b` | flagship | 1, 1, 1, 1, 1, 1 | https://console.groq.com/docs/models | Preview: never recommended |
| `groq-gpt-oss-120b` | mid | 2, 1, 2, 2, 2, 2 | https://console.groq.com/docs/models |  |
| `groq-gpt-oss-20b` | small | 3, 2, 3, 3, 3, 3 | https://console.groq.com/docs/models |  |

## Where judgment was used

- **DeepSeek V4.1 Flash** is classed `mid` although it is DeepSeek's cheapest model: DeepSeek ships only two current models, and its pricing page positions Flash as a general model, not an edge model. A conservative reader could class it `small`.
- **Mistral Large 3 and Medium 3.5** are both classed `flagship` because Mistral positions both as its top-tier general models; Medium 3.5 is priced above Large 3.
- **GPT-6.2 Sol and GPT-6.1 Terra** are classed `mid`; OpenAI names Astra as its frontier line.
- **GPT-OSS 120B** is classed `mid` and **Qwen3.8 27B** `flagship` (preview) on Groq, because Qwen3.8 scored higher than GPT-OSS 120B on the third-party BenchLM aggregate (73 vs 55 as shown at benchlm.ai/hosts/groq). That is one aggregator, not a primary benchmark.
- **Older models** (GPT-4o, GPT-4.1) are placed below the flagship tier on code and agentic work via `tierOverrides`; this is judgment from the SWE-bench and BFCL leaderboards' relative ordering and should be re-checked.
- **Classification at tier 1 for mid models** is the single most aggressive assumption and drives the biggest savings. It is also the one most worth testing on a customer's own labelled sample, which every report tells the user to do.
