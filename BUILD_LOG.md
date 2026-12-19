# BUILD_LOG.md

> **Read this first.** This log is a record of what really happened, and the assignment compares it with the git history. Day 1 was written at build time. **Days 2 to 4 were drafted afterwards from the actual chat record of those days with the coding assistant (Claude), then reviewed by me.** Hours are mine and must be filled in honestly. Days 5 and 6 are blank until I work on them. If I take a day off, I still write the entry with `Hours worked: 0` and a one-line reason, as the brief asks.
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

## Day 2 — 2026-12-17
**Hours worked:** `<fill in your real hours>`
**Shipped today:** Got the project running locally on my own machine (fixed a nested-folder mistake after unzipping, and a port conflict on 3000). Ran the 38 tests and checked the app in the browser. Created the Supabase project and ran `supabase/schema.sql`. Pushed the code to GitHub. Deployed to Vercel (https://trimline-zeta.vercel.app) with the Supabase URL and key as environment variables. Fixed the first production bug: the new-style `sb_secret_` Supabase key is not a JWT, so sending it as a Bearer token failed, and the app showed a misleading "too many reports" message because the rate limiter fails closed when the database is unreachable. Fixed the headers function in `store.ts`. GitHub push protection then blocked my push because I had pasted the real key into `.env.example`; I replaced it with an empty value, amended the commit, pushed, and rotated the Supabase key because it had also appeared in screenshots. Confirmed a report row lands in Supabase and a shared report link opens from a private window.
**Learned:** A rate limiter that fails closed is correct for cost safety but must not tell users they are over the limit when the real problem is the database. Secrets leak through screenshots and template files, not just through `.env.local`. Vercel does not allow `NEXT_PUBLIC_` variables to be marked sensitive, because they are sent to the browser anyway.
**Stuck on:** Folder layout and Windows path confusion took a while. Several Vercel environment-variable screens behaved differently from what I expected. No customer conversations yet.
**Tomorrow:** Fix the misleading limiter message, fill in the README URL, spot-check prices, and start reaching out to people for the three customer conversations.

## Day 3 — 2026-12-18
**Hours worked:** `<fill in your real hours>`
**Shipped today:** Replaced the misleading error with an honest one: a limiter or database failure now returns 503 "temporarily unavailable" instead of 429 "too many reports" (new `checkLimit` function, one new test, 39 tests). Put the live URL in the README. Re-checked six models' prices against the official pages (Claude Haiku/Sonnet/Opus 5.5, GPT-4o, Mistral Small 4 and Ministral 3 3B, DeepSeek V4.1 Flash, Gemini 3.1 Flash-Lite): all matched, and I logged the check in PRICING_SOURCES.md. Left Groq's batch and cache rules unchecked. Wrote `docs/OUTREACH_DRAFTS.md` with messages for finding customers to talk to. Applied the updates to the right folder after copying them into the wrong one at first, ran the checks, pushed, and CI went green. Looked at buying Anthropic API credit and decided not to spend the money.
**Learned:** Git status was the quickest way to find out my files had gone into the wrong folder. Without a paid Anthropic key the AI intake cannot run, so I need a free alternative.
**Stuck on:** Cannot afford the Anthropic API credit, so the live AI intake is untested. Have not yet sent the outreach messages.
**Tomorrow:** Add a free provider option for the AI intake, test it live on odd inputs, and send the outreach messages.

## Day 4 — 2026-12-19
**Hours worked:** `<fill in your real hours>`
**Shipped today:** Added Google Gemini 3.1 Flash-Lite (free tier) as an alternative provider for the plain-English intake, selected by which API key is set (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`). Same prompt and the same Zod validation for both. 45 tests. Got a free Gemini key, added it to Vercel, and ran the intake live for the first time. The normal example ("support chatbot on GPT-4o, 30,000 chats a month") worked correctly. Then tested odd inputs and found two real failures. (1) `hello ....` returned a complete invented workload (GPT-4o, 1,000 requests a month), every field tagged as a guess. Fix: a result is now discarded as insufficient unless the model or the volume was actually stated, plus a new prompt rule. (2) For "Claude Sonnet" and "Gemini Flash" the AI picked a version and showed it as stated, with no "AI guess" tag. Fix: in code, the model field is forced to "AI guess" unless the exact model name appears in the visitor's text. 54 tests. Hit my own intake rate limit (6 per hour) during testing, which confirmed the abuse protection works. Verified "summarise 200k tickets every night" converts to 6,000,000 requests a month. Recorded the findings in PROMPTS.md.
**Learned:** A prompt rule alone is not enough to stop a model from inventing things; the check has to be in code. The model marked its own guesses as "stated" more often than I expected, and I only found that by trying inputs a real user would type. The free tier is enough for this project.
**Stuck on:** I did not record the exact text of some of my test inputs, so the test log in PROMPTS.md still has a TODO row. The Anthropic path has still never been run against the real API. No customer conversations yet.
**Tomorrow:** Fill the TODO row in the test log, hold the first customer conversation, and write the RETRO answers.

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
