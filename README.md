# Trimline: a free LLM cost optimizer

Trimline is a free web app by Meterline (a fictional company created for this assignment). A visitor describes their LLM workload, in a form or in plain English, and gets an instant cost breakdown: what they spend today, which cheaper models meet their quality bar, which pricing levers (caching, batch, routing) they are missing, and a shareable report with its own URL and link preview. It is for engineers and founders whose API bill has grown, and it doubles as a lead-generation asset for Meterline's committed-capacity business.

**Live demo:** https://trimline-zeta.vercel.app (deploy steps below) · **Demo video:** `<ADD YOUR VIDEO LINK HERE>`

## Screenshots

| | |
|---|---|
| ![Landing page with plain-English intake and the workload form](docs/screenshots/1-landing-form.png) | ![Report for a workload with large savings](docs/screenshots/2-report-high-savings.png) |
| ![Honest "already efficient" report](docs/screenshots/3-report-already-efficient.png) | ![Report on a phone](docs/screenshots/4-report-mobile.png) |

The generated share card for the report above: it is a dynamic PNG served from `/r/<id>/opengraph-image`.

## What's in it (all six MVP features)

1. **Workload input**: 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, open-weight on Groq), flagship / mid / small model each, multiple lines per workload, all required fields, state persisted in `localStorage`.
2. **Plain-English intake**: Claude Haiku via a forced tool call (or Gemini 3.1 Flash-Lite in JSON mode if you only have a free Google key), validated with Zod, inferred values tagged "AI guess", user reviews before anything is calculated, full manual fallback. Prompts in [PROMPTS.md](PROMPTS.md).
3. **Cost engine**: deterministic TypeScript. Downgrade, routing, caching, batch, Meterline commit, applied in a fixed order so nothing is double-counted. [MODEL_TIERS.md](MODEL_TIERS.md), [PRICING_SOURCES.md](PRICING_SOURCES.md).
4. **Results page**: headline numbers, per-line breakdown, top-three options, lever chart, Meterline CTA above $1,000/month, honest "already efficient" state with a price-drop signup.
5. **Lead capture and abuse protection**: Supabase, Resend, per-IP and per-email rate limits, honeypot, size limits, a hard daily LLM cap clamped to $5.
6. **Shareable URL**: `/r/<id>`, no email or company on it, dynamic Open Graph image with the savings figure, Twitter/X card tags, `noindex`.

## Quick start

Requires Node 20+.

```bash
npm install
cp .env.example .env.local   # all variables are optional for local use
npm run dev                  # http://localhost:3000
```

With no environment variables the app runs fully: reports are kept in memory, AI intake shows its manual-form fallback, and no email is sent. Add keys to turn each piece on.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Absolute URL used in share links, OG tags and emails |
| `NEXT_PUBLIC_BOOKING_URL` | Calendar link for the Meterline call CTA (falls back to a mailto) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Storage, rate limits, spend cap. Server-only. Run `supabase/schema.sql` once |
| `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`, `INTAKE_PROVIDER`, `INTAKE_MODEL` | AI intake (server-only). Set one key. Default models: `claude-haiku-5-5` (Anthropic), `gemini-3.1-flash-lite` (Gemini, has a free tier). If both keys exist Anthropic is used unless `INTAKE_PROVIDER=gemini` |
| `LLM_DAILY_CAP_USD` | Daily LLM spend cap, default 2, clamped to 5 in code |
| `INTAKE_ENABLED` | `false` switches AI intake off |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email |
| `RATE_LIMIT_SALT` | Salt for hashing IPs before they are stored |

No secret is in the repo or the client bundle; the only `NEXT_PUBLIC_` variables are the site URL and booking link.

### Deploy (Vercel)

1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Push this repo to GitHub, import it in Vercel, and set the variables above (production).
3. Set `NEXT_PUBLIC_SITE_URL` to the deployed URL and redeploy so share links and OG tags are absolute.
4. Verify a sending domain in Resend and set `EMAIL_FROM`.

### Checks

```bash
npm run check   # lint + type-check + tests (what CI runs)
npm run build
```

Lighthouse (mobile, default throttling) on a local production build: home page Performance 97 / Accessibility 100 / Best Practices 96; report page 94 / 100 / 96. Re-run on the deployed URL before submitting; numbers there will differ.

## Decisions (5 trade-offs)

1. **AI only drafts the form; the maths is code.** The LLM can mis-guess a volume but cannot put a wrong dollar figure on the page, and every number is reproducible and testable. The cost is that intake can't explain *why* a model fits; the reasons are templated.
2. **Report snapshots, not recompute-on-view.** A shared link keeps showing the figure it was shared with, and the OG card always matches the page. The cost is that a stale report doesn't reflect price changes; the schema stores the inputs so a future re-run job can.
3. **Conservative recommendations.** Preview and older-generation models are never recommended, DeepSeek peak pricing is blended in, routing pays for its own classifier, and Mistral is modelled with no batch discount because none is published. This understates some savings on purpose: a tool that over-claims loses the trust it needs for the Meterline call.
4. **Headline numbers exclude Meterline's 20% commit.** It would make the number bigger, but it is an assumption and a sales pitch. It is shown separately, and a large one only appears when total savings pass $1,000/month.
5. **Plain `fetch` to Supabase and Anthropic instead of SDKs, and Postgres for rate limiting.** Smaller bundle, fewer dependencies, one datastore to run, and atomic counters in SQL. The cost is a hot row at very high volume, listed in ARCHITECTURE.md with the fix.

## Documentation map

[ARCHITECTURE.md](ARCHITECTURE.md) · [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md) · [TESTS.md](TESTS.md) · [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) · [PROMPTS.md](PROMPTS.md) · [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](LANDING_COPY.md) · [METRICS.md](METRICS.md)

*Meterline is a fictional company created for this assignment.*
