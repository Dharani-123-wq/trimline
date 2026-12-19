# ARCHITECTURE.md

## System diagram

```mermaid
flowchart LR
  V[Visitor] --> UI[Next.js app<br/>React client form]
  UI -- "free text (max 1,200 chars)" --> INT[/api/intake/]
  INT --> RL{Rate limit<br/>6/h per IP}
  RL --> CAP{Daily $ cap<br/>reserve worst case}
  CAP --> LLM[Anthropic Haiku<br/>forced tool call]
  LLM --> ZOD[Zod validation]
  ZOD -- valid --> UI
  ZOD -- invalid / timeout / cap --> FB[Fallback message:<br/>manual form]
  FB --> UI
  UI -- "reviewed lines" --> REP[/api/report/]
  REP --> ENG[Deterministic cost engine<br/>src/lib/engine]
  ENG --> DB[(Supabase Postgres<br/>reports, leads,<br/>rate_limits, llm_spend)]
  REP -- "id" --> UI
  UI --> PAGE["/r/[id] public page<br/>(server-rendered)"]
  PAGE --> DB
  PAGE --> OG["/r/[id]/opengraph-image<br/>(next/og)"]
  PAGE -- "email + optional fields" --> LEAD[/api/lead/]
  LEAD --> DB
  LEAD --> MAIL[Resend]
```

## Data flow: plain English to final report

1. The visitor types a description. The client sends it to `/api/intake`.
2. The server validates length (10 to 1,200 chars), checks the per-IP limit, and **reserves the worst-case cost of the call against the daily cap before calling the model**.
3. The configured provider is called. Anthropic Haiku gets a forced tool call whose input schema is generated from the Zod schema. Gemini (the free-tier option) is called in JSON mode with the same schema written into the prompt, because I did not verify Google's schema dialect against ours. Either way the output is validated with Zod and nothing unvalidated is ever used. Valid output is returned; anything else becomes a typed fallback reason and a plain message.
4. The client fills the form from the result, marks every inferred value "AI guess", and waits. **No cost is calculated until the visitor presses the button.** Editing a value clears its tag.
5. The reviewed lines go to `/api/report`. The server re-validates them (never trusting the client), runs the pure engine, stores `{inputs, result}` under a random 10-character id, and returns the id.
6. `/r/[id]` renders from the stored snapshot, so a shared figure never changes retroactively. The Open Graph image is generated from the same snapshot.
7. Email is requested only on the results page. `/api/lead` stores it in a separate table, never on the report row, and sends the link.

## Why this stack

- **Next.js (App Router) + TypeScript + Tailwind v4.** The product needs server-rendered shareable pages with per-page metadata, a dynamic OG image, and serverless API routes that keep keys off the client, all in one deploy. Next gives all of that with no second service. Alternatives considered: Vite SPA (no SSR means weak link previews, the growth loop), SvelteKit (equally good, but I am faster to ship correct, typed React under a deadline).
- **TypeScript.** The engine is money maths; types and `noUncheckedIndexedAccess` catch a class of mistakes. Zod gives one schema for form input, API input, and LLM output.
- **Supabase (Postgres) via plain `fetch` to PostgREST.** One database for reports, leads, rate limits and spend, with atomic SQL functions for the counters. No client library keeps the bundle and cold start small. An in-memory store is used when it is not configured, so the app runs locally with zero setup.
- **Resend** for the one transactional email. **Vercel** for hosting.

## Cost engine in brief

Levers are applied in a fixed order: model downgrade, routing, caching, batch, then the 20% Meterline commit. Each lever's saving is `cost before − cost after`, so the savings sum exactly to the total and **caching is priced on the model you end up on, not the one you left**. This is proven by tests in `tests/cost-engine.test.ts`. Full assumptions are in the app's `/methodology` page.

### Routing assumptions

A share of requests is "easy": chat 40%, summarisation 30%, RAG 25%, code 20%, agentic 10%, classification 0% (already small-model work). The share is halved when quality must stay frontier and zero for "cheapest that works". These are assumptions from how production traffic typically splits into short, simple turns and long, hard ones; they are not measured on your data, and the report says so. A 300-token classifier call is charged on every request so routing is not presented as free; if routing does not still win after paying for it, it is dropped.

## How LLM cost and latency are bounded

| Control | Value | If it trips |
|---|---|---|
| Max description length | 1,200 chars (client and server) | 400, manual form |
| Max output tokens | 1,200 | n/a |
| Model | Haiku-class (or Gemini Flash-Lite), `temperature: 0` | n/a |
| Timeout | 12 s | fallback message, manual form |
| Rate limit | 6 intake calls per IP per hour (SHA-256 of IP + salt, fixed window in Postgres) | 429 + fallback message |
| Daily spend cap | `LLM_DAILY_CAP_USD`, default $2, **clamped to $5 in code** | 503 + fallback message; resets at 00:00 UTC |
| Cap accounting | worst-case cost reserved before the call, never refunded | the cap can only be conservative |
| Kill switch | `INTAKE_ENABLED=false` | everything works, manual only |

Worst-case cost per call is about $0.001, so $2 allows roughly 2,000 calls a day. The cap is global and atomic in SQL, so concurrent requests cannot jointly overshoot it. If the database cannot confirm the budget, the call is **not** made (fail closed). The lead form is limited to 5 submissions per IP per hour and 3 per email address per hour (stops mail-bombing), with a honeypot field and a 4 KB body limit. Report creation is limited to 30 per IP per hour.

## What I'd change for 10,000 reports a day

10,000 a day is about 0.12 a second on average, so compute is not the issue; these are:

1. **Rate limiting and spend counters out of Postgres into Redis** (Upstash). A write per request to one hot `llm_spend` row will contend; use per-instance leaky buckets that sync to Redis in batches.
2. **Report reads behind a CDN.** Reports are immutable, so cache `/r/[id]` and the OG image at the edge with long TTLs and drop `force-dynamic`. Generate OG images once, on first request, and store them in object storage.
3. **Queue the email** (and later price-change alerts) instead of sending it inline, with retries and a bounce/complaint webhook.
4. **Bot protection**: a Turnstile or hCaptcha challenge on the lead form and the intake box. At this volume IP limits alone are not enough.
5. **Pricing as data**: move the catalog out of code into a versioned table with an effective date, so price changes do not need a deploy and old reports can be re-run for the price-alert feature.
6. **Retention**: expire reports nobody has opened in 90 days, and purge rate-limit rows on a schedule instead of inside the function.
7. **Observability**: structured logs, error tracking, and an alert on cap utilisation above 70%.
