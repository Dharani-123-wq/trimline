/* Generates the per-model tables in PRICING_SOURCES.md and MODEL_TIERS.md from the catalog.
   Run: npx vite-node scripts/gen-docs.ts */
import { writeFileSync } from "node:fs";
import { CATALOG, PROVIDER_LABELS } from "../src/lib/catalog";
import { CLASS_TIERS, REQUIRED_TIER, tierFor } from "../src/lib/tiers";
import { PROVIDERS, TASK_TYPES } from "../src/lib/types";

const checked = "2026-12-16";

let p = `# PRICING_SOURCES.md

Every price used by the cost engine (\`src/lib/catalog.ts\`). USD per 1M tokens, standard tier, short context. Each model id below is checked by \`tests/catalog.test.ts\`, so a model cannot be added to the engine without appearing here.

Method: each official page was fetched or searched on **${checked}**. Where my tooling returned a stored copy of a page rather than a live render, the exact figure is still the one the official page showed; re-verify before launch (prices move weekly). Third-party sites were used only to find the official URL, never as the source of a number, except where flagged below.

## Known caveats (read these first)

- **Mistral Large 4** appears on docs.mistral.ai at $0.70 / $2.10, but third-party trackers report a launch promotion with a regular price of $1.36 / $4.18. Because I could not confirm which is list, Large 4 is **excluded**; Mistral Large 3 ($0.50 / $1.50, listed on docs.mistral.ai/models/pricing) is used instead. Mistral's batch discount is not published on that page, so the engine models Mistral as having **no batch API**.
- **Gemini 3.7 / 3.8 Flash** show introductory pricing through 2026-12-31 and double on 2027-01-01. They are excluded; Gemini 3.5 Flash and 3.1 Flash-Lite are used. Gemini 3.1 Pro is a **preview** model and is never recommended.
- **Groq** no longer lists Llama models publicly (enterprise / contact sales), so the open-weight line uses Qwen3.8 27B (preview), GPT-OSS 120B and GPT-OSS 20B. Token prices are from console.groq.com/docs/models. The 50% cached-input and 50% batch discounts, and the rule that they do not combine, come from Groq's caching and batch docs as summarised by third-party pages (flexprice.io, morphllm.com); I could not open the Groq docs pages directly. **Re-verify these two rules.**
- **OpenAI** cache pricing: the page shows both "cached input" and "cache writes" columns for some models. The engine uses the cached-input read price and assumes automatic (implicit) caching with no write premium. Batch is 50% off Standard for listed models.
- **DeepSeek** charges 2x during peak hours (Mon-Fri 01:00-04:00 and 06:00-10:00 UTC). Listed prices below are off-peak; the engine multiplies by 1 + 35/168 = 1.208 to blend peak. DeepSeek has two current models, so there is no separate "mid" model; Flash is classed \`mid\`.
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
`;

for (const prov of PROVIDERS) {
  p += `\n## ${PROVIDER_LABELS[prov]}\n\n`;
  for (const m of CATALOG.filter((x) => x.provider === prov)) {
    const flags = [m.legacy ? "older generation, selectable as current only" : "", m.preview ? "preview, never recommended" : ""].filter(Boolean).join("; ");
    p += `- \`${m.id}\` (${m.name}${flags ? `; ${flags}` : ""}): input $${m.inputPerM} / output $${m.outputPerM} per 1M tokens — ${m.sourceUrl} — checked ${m.checked}\n`;
    const extra: string[] = [];
    if (m.cacheReadPerM !== undefined) extra.push(`cache read $${m.cacheReadPerM}${m.cacheWritePerM !== undefined ? `, cache write $${m.cacheWritePerM}` : ", no write premium"}${m.cacheStoragePerMHour ? `, storage $${m.cacheStoragePerMHour}/1M tokens/hour` : ""}, assumed TTL ${m.cacheTtlMin ?? 5} min`);
    else extra.push("no prompt caching modelled");
    extra.push(m.batchDiscount !== undefined ? `batch ${m.batchDiscount * 100}% off${m.batchStacksWithCache ? "" : " (does not combine with caching)"}` : "no batch discount modelled");
    p += `  - Prompt caching and batch: ${extra.join("; ")} — ${m.sourceUrl} — checked ${m.checked}\n`;
  }
}
writeFileSync("PRICING_SOURCES.md", p);

let t = `# MODEL_TIERS.md

Quality tiers per task type. **1 = frontier, 2 = strong, 3 = efficient.** The executable copy is \`src/lib/tiers.ts\`; \`tests/catalog.test.ts\` checks every model is listed here.

## Honest note on evidence

Placements are made at the level of *model class* (flagship / mid / small) from each provider's own positioning in its model documentation, cross-checked against public leaderboards that rank classes consistently. I did **not** pull a per-model benchmark score for every model in the catalog, and I am not going to invent scores. Before launch, open the leaderboards below, and for any model where its score contradicts its class placement, add an entry to \`tierOverrides\` in \`catalog.ts\` (the engine already supports this) and record it in "Where judgment was used".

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
`;
for (const task of TASK_TYPES) t += `| ${task} | ${CLASS_TIERS[task].flagship} | ${CLASS_TIERS[task].mid} | ${CLASS_TIERS[task].small} |\n`;
t += `
## Required tier by stated quality bar

A model qualifies if its tier number is **at most** the value shown.

| Task | must stay frontier | good enough | cheapest that works |
|---|---|---|---|
`;
for (const task of TASK_TYPES) t += `| ${task} | ${REQUIRED_TIER[task].frontier} | ${REQUIRED_TIER[task].good_enough} | ${REQUIRED_TIER[task].cheapest} |\n`;
t += `
Why these cut-offs: classification and extraction are where small models match large ones, so even "frontier" accepts mid-class models and "good enough" accepts small ones. RAG, code and agentic work degrade fastest on small models (grounding errors, broken tool calls, subtle bugs), so "cheapest that works" is held at tier 2 for them.

## Per-model placement

Source for every row: the provider's model documentation (class positioning) plus the leaderboards above. Columns are the tier for chat / classification / summarisation / RAG / code / agentic.

| Model id | Class | Tiers (chat, class., summ., RAG, code, agentic) | Provider docs (class evidence) | Note |
|---|---|---|---|---|
`;
const docs: Record<string, string> = {
  anthropic: "https://platform.claude.com/docs/en/about-claude/models/overview",
  openai: "https://developers.openai.com/api/docs/models",
  google: "https://ai.google.dev/gemini-api/docs/models",
  mistral: "https://docs.mistral.ai/getting-started/models",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  groq: "https://console.groq.com/docs/models",
};
for (const m of CATALOG) {
  const tiers = (["chat", "classification", "summarisation", "rag", "code", "agentic"] as const).map((k) => tierFor(m, k)).join(", ");
  const note = m.tierOverrides ? "Per-task override (older generation, placed below its class on code/agentic)" : m.preview ? "Preview: never recommended" : m.legacy ? "Older generation: selectable as current only" : "";
  t += `| \`${m.id}\` | ${m.class} | ${tiers} | ${docs[m.provider]} | ${note} |\n`;
}
t += `
## Where judgment was used

- **DeepSeek V4.1 Flash** is classed \`mid\` although it is DeepSeek's cheapest model: DeepSeek ships only two current models, and its pricing page positions Flash as a general model, not an edge model. A conservative reader could class it \`small\`.
- **Mistral Large 3 and Medium 3.5** are both classed \`flagship\` because Mistral positions both as its top-tier general models; Medium 3.5 is priced above Large 3.
- **GPT-6.2 Sol and GPT-6.1 Terra** are classed \`mid\`; OpenAI names Astra as its frontier line.
- **GPT-OSS 120B** is classed \`mid\` and **Qwen3.8 27B** \`flagship\` (preview) on Groq, because Qwen3.8 scored higher than GPT-OSS 120B on the third-party BenchLM aggregate (73 vs 55 as shown at benchlm.ai/hosts/groq). That is one aggregator, not a primary benchmark.
- **Older models** (GPT-4o, GPT-4.1) are placed below the flagship tier on code and agentic work via \`tierOverrides\`; this is judgment from the SWE-bench and BFCL leaderboards' relative ordering and should be re-checked.
- **Classification at tier 1 for mid models** is the single most aggressive assumption and drives the biggest savings. It is also the one most worth testing on a customer's own labelled sample, which every report tells the user to do.
`;
writeFileSync("MODEL_TIERS.md", t);
console.log("docs generated");
