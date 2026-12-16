# LANDING_COPY.md

Implemented in `src/app/page.tsx` and `src/app/r/[id]/page.tsx`.

## Hero

**Headline (7 words):** Cut your LLM bill without cutting quality.

**Subheadline (22 words):** Describe your workload. Get cheaper models that meet your quality bar, plus the caching and batch savings you're missing. Free, no login.

## Primary CTA

**Show my savings** (becomes "Looks right: show my savings" after the AI has filled in guesses, so the user is nudged to review first).

Secondary: "Fill the form for me" and "Try an example". On the report page: "Email me this report", "Talk to Meterline" (only when savings are over $1,000 a month), "Tell me when prices drop" (only when there is little or nothing to save).

## Social proof block (MOCKED: placeholder copy, not real customers or quotes)

> **Mocked for the assignment. Replace with real quotes from CUSTOMER_CONVERSATIONS.md, with permission, before launch.**
>
> - "[Mocked quote] I assumed we needed the big model for ticket tagging. The report showed a model about 60x cheaper." *Mock persona: Head of Engineering, 12-person startup*
> - "[Mocked quote] The honest 'you're already efficient' page is why I trusted the other numbers." *Mock persona: Founder, seed-stage AI product*
> - Strip: "Prices from 6 providers, checked 2026-12-16" (this one is real)

## FAQ

1. **Is my data stored?** Only what you submit: the workload numbers behind your report, which power its share link. Your email and company are stored separately and never appear on the public page. The plain-English box is sent to an AI model to draft the form and is not saved. Don't paste secrets or customer data into it.
2. **How accurate is this?** Prices are copied from each provider's official pricing page and dated. Quality tiers are judgment calls backed by published benchmarks and listed on the methodology page. Treat the result as a shortlist to test on your own prompts, not a promise.
3. **What's in it for Meterline?** Meterline sells committed capacity, so we only win when your bill is large and sensible. If you're already efficient, we say so and don't invent savings.
4. **Do I need to know my token counts?** No. Describe the workload in plain English and we'll draft the numbers, mark which ones are guesses, and let you edit them before anything is calculated.
5. **Does it work without the AI?** Yes. The AI only drafts the form. Every cost and recommendation comes from deterministic code, and the manual form is always there.
