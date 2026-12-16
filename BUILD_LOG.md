# BUILD_LOG.md

> **Read this first.** This log is a record of what really happened, and the assignment compares it with the git history. Only Day 1 is filled in, and only with work that was actually done. **Days 2 to 6 are blank on purpose: write them yourself on the days you work, with your real hours.** Do not back-fill them. If you take a day off, write the entry anyway with `Hours worked: 0` and a one-line reason, as the brief asks.
>
> Assumptions I made where the brief was ambiguous (the brief asks for these to be written here):
> - "Current models as of submission week" = the models on each provider's official pricing page on 2026-12-16 (see PRICING_SOURCES.md for exclusions and why).
> - The open-weight provider is Groq; Llama is enterprise-only there, so GPT-OSS and Qwen are used.
> - Meterline's commit discount is a flat 20% applied last; headline savings exclude it.
> - Baseline spend is list price with no caching or batch unless the user says otherwise.
> - Quality tiers are class-level judgments (MODEL_TIERS.md), not per-model benchmark scores.

## Day 1 — 2026-12-16
**Hours worked:** `<fill in your real hours>`
**Shipped today:** Read the brief end to end. Verified current prices for six providers against official pages. Built the Next.js + TypeScript app: model catalog, tier matrix, deterministic cost engine with ordered levers, Zod schemas, AI intake (forced tool call, validation, fallbacks), Supabase schema and store with an in-memory dev fallback, rate limits and a hard daily spend cap, lead capture and Resend email, shareable report pages with a dynamic OG image, methodology page, CI workflow, 38 tests. Drafted all required markdown files. Took screenshots and ran Lighthouse locally on a production build (97/100/96 on the home page). This work was done with Claude as the coding assistant; see RETRO.md.
**Learned:** Provider pricing is messier than the headline rates: DeepSeek has peak and off-peak pricing, Groq says batch and cache discounts don't combine, Gemini has storage fees on top of cache reads, several sites disagree about Mistral Large 4, and Groq no longer lists Llama publicly.
**Stuck on:** Could not run the intake prompt against the live API (no key available). Could not deploy or record the demo video. No customer conversations yet.
**Tomorrow:** Deploy to Vercel with Supabase and Resend, run the intake prompt on 10+ real descriptions and log failures in PROMPTS.md, start the three customer conversations.

## Day 2 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 3 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 4 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 5 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 6 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**
