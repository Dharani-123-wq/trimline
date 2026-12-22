# Trimline – LLM Cost Optimizer

**Spend less on LLM APIs. Choose smarter models. Keep the quality you need.**

Trimline is a free LLM cost optimization web application built for Meterline, a fictional company created for this assignment.

It helps developers, engineering teams and founders understand their LLM API expenses and identify opportunities to reduce costs without unnecessarily sacrificing output quality.

Users can describe their AI workload through a structured form or plain English. Trimline generates a cost analysis showing current monthly spending, optimized spending, recommended models, potential savings and available pricing optimizations.

Every generated report has a shareable URL and a dynamically generated social preview.

---

## Project Links

| Resource | Link |
|---|---|
| Live Application | https://trimline-zeta.vercel.app |
| GitHub Repository | https://github.com/Dharani-123-wq/trimline |
| Demo Video | https://drive.google.com/file/d/1eqhXgoXU7lKo4Vdt-m3_4o-lAGv7sdbO/view |

---
## Screenshots

### Pages (captured from a local production build)

| Landing page with plain-English intake and workload form | Report for a workload with large savings |
|:---:|:---:|
| ![Landing Page](docs/screenshots/1-landing-form.png) | ![Large Savings Report](docs/screenshots/2-report-high-savings.png) |

| Honest "already efficient" report | Report on a phone |
|:---:|:---:|
| ![Efficient Report](docs/screenshots/3-report-already-efficient.png) | ![Mobile Report](docs/screenshots/4-report-mobile.png) |

The generated share card for a report is a dynamic PNG served from `/r/<id>/opengraph-image`.

### Output from the deployed site

A real report from https://trimline-zeta.vercel.app for a support chatbot on GPT-4o at 2,000,000 requests a month (screenshots taken on 2026-12-21).

**Report summary:** spend today, optimised spend and annual savings, with the date prices were checked.

![Report summary: $14,500/mo today, $732/mo optimised, $165,216 a year saved](docs/screenshots/live-1-report-summary.png)

**Meterline call to action,** shown because savings are above $1,000/month. The 20% commit discount is modelled separately from the headline.

![Meterline call to action with the modelled 20% commit discount](docs/screenshots/live-2-meterline-cta.png)

**Where the savings come from:** each lever is applied in a fixed order, so nothing is counted twice.

![Savings breakdown by lever: cheaper model, routing, caching, batch](docs/screenshots/live-3-savings-breakdown.png)

**Line by line:** today's model, the recommendation, the reasoning, and the top options with their trade-offs.

![Line-by-line recommendation with options and trade-offs](docs/screenshots/live-4-line-by-line.png)

**Save this report:** share link and the lead form.

![Save this report form with copy share link and email fields](docs/screenshots/live-5-save-report-form.png)

---

## Product Overview

Trimline addresses a common challenge in AI application development: choosing the right model while keeping API costs manageable.

Different LLM providers offer different pricing structures, and selecting the most expensive model for every task can lead to unnecessary spending.

Trimline analyzes workload requirements and identifies opportunities through:

- Model downgrading based on quality requirements.
- Task-based model routing.
- Prompt caching.
- Batch processing.
- Separate committed-capacity savings estimates.

The result is a transparent cost comparison with explanations behind each recommendation.

---

## Key Features

### 1. Multi-Provider Workload Configuration

Supports six LLM providers:

- OpenAI
- Anthropic
- Google Gemini
- Mistral
- DeepSeek
- Groq (open-weight models)

The catalog contains 32 models across different capability and pricing levels.

Users can configure multiple workload lines with:

- Provider and model selection.
- Monthly request volume.
- Average input and output tokens.
- Task type.
- Required quality level.
- Repeated prompt prefix percentage.
- Batch processing eligibility.

Form data is persisted using browser local storage to prevent accidental loss during navigation or reloads.

### 2. AI-Powered Plain-English Intake

Users can describe their workload in everyday language instead of manually entering every field.

**AI provider:** Google Gemini 3.1 Flash-Lite.

The intake workflow:

1. Accepts a natural-language workload description.
2. Converts it into structured workload data.
3. Validates the response using Zod schemas.
4. Marks inferred values as AI guesses.
5. Allows users to review and edit the generated information.
6. Falls back to the manual form when validation fails or the AI service is unavailable.

The AI assists with workload interpretation only. All cost calculations and optimization recommendations are performed by deterministic TypeScript logic.

Prompt design, validation rules and live testing observations are documented in [PROMPTS.md](PROMPTS.md).

### 3. Deterministic Cost Optimization Engine

The optimization engine calculates estimated costs using published provider pricing.

It applies optimization levers in a fixed sequence:

1. Model downgrading.
2. Task-based routing.
3. Prompt caching.
4. Batch processing.
5. Meterline committed-capacity estimate.

The calculations are deterministic, reproducible and independently testable.

The engine avoids double-counting savings and presents the optimization results separately.

Supporting documentation:

- [MODEL_TIERS.md](MODEL_TIERS.md)
- [PRICING_SOURCES.md](PRICING_SOURCES.md)

### 4. Detailed Cost Analysis and Reports

Each report presents:

- Current estimated monthly spending.
- Optimized monthly spending.
- Estimated monthly savings.
- Annualized savings.
- Recommended models.
- Alternative model options.
- Explanation of recommendations.
- Savings by optimization lever.
- Separate committed-capacity estimates.

The application also provides two different recommendation experiences:

**High-savings workloads:** Displays the potential savings and Meterline committed-capacity call to action when estimated monthly savings exceed $1,000.

**Already-efficient workloads:** Provides an honest message when estimated savings are below $50/month, with an option to receive price-drop updates.

### 5. Lead Capture and Abuse Protection

The application uses Supabase for persistent report and lead storage.

Lead capture includes:

- Email address.
- Optional company information.
- Optional role.
- Monthly spending band.
- Interest selection.

Resend integration supports transactional email when the required environment variables are configured.

Additional protections include:

- Per-IP and per-email rate limits.
- Honeypot validation.
- Request-size limits.
- Daily LLM spending protection.
- A hard maximum daily LLM budget of $5.

### 6. Shareable Reports

Every generated report receives a unique public URL:

`/r/<id>`

Shared reports include:

- Workload details.
- Recommended models.
- Estimated spending.
- Savings breakdown.
- Dynamic Open Graph image.
- Twitter/X preview metadata.

Personal lead information, including email and company details, is excluded from the public report.

Reports use stored snapshots so the shared figures remain consistent with the original calculation.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| AI Intake | Google Gemini 3.1 Flash-Lite |
| Validation | Zod |
| Database | Supabase, PostgreSQL |
| Cost Engine | TypeScript |
| Charts | Custom-built (no chart library) |
| Email | Resend |
| Testing | Vitest |
| Deployment | Vercel |
| CI/CD | GitHub Actions |

---

## Architecture and Engineering Decisions

### 1. AI interprets; code calculates

The LLM converts natural-language descriptions into structured workload data.

It does not calculate costs or determine final savings.

This separation improves reliability, reproducibility and testability.

### 2. Report snapshots

Reports store their original workload inputs and calculated results.

This ensures that a previously shared report continues to display the same figures rather than changing unexpectedly when pricing data is updated.

### 3. Conservative model recommendations

Model recommendations are based on task requirements, quality tiers and published pricing assumptions.

The engine avoids making recommendations solely because a model is cheaper.

### 4. Transparent committed-capacity estimates

Meterline's assumed 20% committed-capacity discount is displayed separately from the main optimization savings.

This prevents a commercial assumption from inflating the headline savings calculation.

### 5. Server-side integrations

Database access, AI API requests and email operations are handled server-side.

Sensitive credentials are not exposed through client-side code.

Additional architectural details and trade-offs are documented in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Honest Implementation Status

- The live plain-English intake uses Google Gemini 3.1 Flash-Lite.
- An Anthropic (Claude Haiku) option for the intake is built and its response parsing is unit-tested, but it has not been run against the live Anthropic API because no API credit was purchased.
- AI-generated workload data is validated before being accepted.
- Two intake validation issues were discovered during live testing and fixed.
- The application supports six LLM providers and 32 catalog models.
- Pricing references are documented in `PRICING_SOURCES.md`.
- Initial pricing verification was performed on December 16, 2026, with a further six-model spot-check on December 18, 2026.
- Groq pricing and its batch/caching rules still require further verification.
- The cost engine models price and class-level quality tiers. It does not independently model latency, rate limits, data residency or compliance.
- Lead information is saved through Supabase.
- Transactional email depends on Resend configuration.
- AI intake has rate limits and a daily spending cap.
- The application provides a manual workload-entry fallback when AI intake is unavailable.

---

## Getting Started

### Prerequisites

- Node.js 20 or later.
- npm.
- A Google Gemini API key for AI-powered intake (optional for manual mode).

### Installation

Clone the repository:

```bash
git clone https://github.com/Dharani-123-wq/trimline.git
cd trimline
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env.local
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Without environment variables, the application can run with its manual workload-entry fallback and development storage configuration.

---

## Environment Variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Absolute application URL used for reports and social previews |
| `NEXT_PUBLIC_BOOKING_URL` | Meterline call-booking URL |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side database access |
| `GEMINI_API_KEY` | Google Gemini API access for AI intake (used on the live site) |
| `ANTHROPIC_API_KEY` | Optional alternative provider for AI intake (Claude Haiku). Built and unit-tested, not run live |
| `INTAKE_PROVIDER` | Intake provider configuration, if supported by the deployment |
| `INTAKE_MODEL` | Gemini intake model configuration |
| `LLM_DAILY_CAP_USD` | Daily LLM spending limit, capped at $5 |
| `INTAKE_ENABLED` | Enables or disables AI intake |
| `RESEND_API_KEY` | Transactional email integration |
| `EMAIL_FROM` | Sender email address |
| `RATE_LIMIT_SALT` | Salt used when hashing IP addresses |

All secret environment variables must remain server-side.

The `.env.example` file contains placeholders rather than real credentials.

---

## Database Setup

1. Create a Supabase project.
2. Open the Supabase SQL editor.
3. Execute:

```text
supabase/schema.sql
```

4. Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. Redeploy the application if using Vercel.

---

## Testing and Quality Checks

Run the project's validation commands:

```bash
npm run check
```

This runs the configured linting, type-checking and automated tests.

Build the production application:

```bash
npm run build
```

The project documentation records a test suite of 54 tests across four test files:

- Cost engine.
- Model catalogue.
- AI-output validation.
- API guards.

See [TESTS.md](TESTS.md) for test coverage and test cases.

### Lighthouse

The recorded Lighthouse results were measured on a local production build, not on the deployed website.

| Page | Performance | Accessibility | Best Practices |
|---|---:|---:|---:|
| Home | 97 | 100 | 96 |
| Report | 94 | 100 | 96 |

Actual results may vary depending on the browser, network conditions and deployment environment.

---

## Documentation

The repository includes the following supporting documents:

| Document | Description |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Application architecture and technical decisions |
| [BUILD_LOG.md](BUILD_LOG.md) | Six-day development record |
| [RETRO.md](RETRO.md) | Project reflection and lessons learned |
| [TESTS.md](TESTS.md) | Automated testing and validation |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Provider pricing references |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Model quality-tier assumptions |
| [PROMPTS.md](PROMPTS.md) | AI intake prompts and validation findings |
| [GTM.md](GTM.md) | Go-to-market strategy |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Business model and economic assumptions |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Customer discovery notes and findings |
| [LANDING_COPY.md](LANDING_COPY.md) | Landing-page content |
| [METRICS.md](METRICS.md) | Product metrics and measurement |
| [docs/OUTREACH_DRAFTS.md](docs/OUTREACH_DRAFTS.md) | Customer outreach templates |

---

## Future Improvements

Potential future enhancements include:

- Automated provider pricing updates.
- CSV-based API usage imports.
- Historical spending analysis.
- Price-drop alerts.
- Live prompt quality comparisons.
- Additional provider integrations.
- Advanced usage analytics.
- Embedded cost estimation widgets.

---

## Assignment Context

Trimline was developed as part of a six-day product-building assignment.

**Meterline is a fictional company created for this assignment.**

The application demonstrates LLM cost estimation, deterministic optimization, AI-assisted workload intake, report generation, backend integrations and product-oriented engineering decisions.
