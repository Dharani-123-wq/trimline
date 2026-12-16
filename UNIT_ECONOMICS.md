# UNIT_ECONOMICS.md

All numbers are my assumptions, not Meterline data. Change them and the conclusions change; the structure is the point.

## What a converted customer is worth

Assume the typical converted customer commits **$5,000 a month** of list-equivalent API spend.

- Customer pays 80% of list (the 20% commit discount): **$4,000/month revenue, $48,000/year**.
- Meterline buys capacity at an assumed 72% of list from providers (a committed-use deal). Gross margin: $4,000 − $3,600 = **$400/month, $4,800/year (10% of revenue)**.
- Expected life 2.5 years (renewal around 60%, since switching providers is easy). **Lifetime gross profit (LTV) = $4,800 × 2.5 = $12,000.**
- The routing gateway is extra upside (a per-request fee) that I have deliberately left out.

## Funnel per 1,000 visitors

| Step | Rate | Count |
|---|---|---|
| Visitors | | 1,000 |
| Complete a report | 25% | 250 |
| Leave an email | 20% of reports | 50 |
| Qualified (over $1,000/mo savings) | 25% of emails | 12.5 |
| Book a call | 30% of qualified | 3.75 |
| Become paying | 15% of calls | **0.56** |

So one paying customer costs about **1,780 visitors**.

## CAC by channel (founder time valued at $75/hour, no paid spend)

| Channel | Cost | Visitors | Customers | CAC |
|---|---|---|---|---|
| Show HN and Product Hunt launch | 40 h = $3,000 | 4,000 | 2.2 | **$1,360** |
| Community answers (Reddit, Discord, X) | 20 h/month = $1,500 | 1,500/month | 0.84 | **$1,790** |
| Five comparison pages (SEO) | 60 h = $4,500 once | ~7,200 over 12 months | 4.0 | **$1,120** |
| Gateway customer email (Meterline-only) | ~$0, existing list | n/a | warmer than cold: assume 3x conversion | well under $500 |

Blended across the three cold channels: $9,000 of time for about 7.0 customers = **CAC of about $1,300**, or about **$0.71 per visitor** (12,700 visitors).

## Conversion needed to be profitable

I want LTV:CAC of at least 3, so CAC must be at most $12,000 / 3 = **$4,000**. At $0.71 per visitor that needs at least $0.71 / $4,000 = **0.18 customers per 1,000 visitors**. The plan gives 0.56, a 3.1x cushion.

The weakest links are call booking and closing. If booking falls to 15% of qualified leads and closing to 10%, the rate is 12.5 × 0.15 × 0.10 = 0.19 per 1,000 and CAC is about $3,800: right at the line. The minimum bar to hold is therefore **qualified lead → call ≥ 15% and call → customer ≥ 10%**, with the other steps at plan. Report → email (20%) is the next most fragile step; below about 6% the model no longer clears the $4,000 CAC ceiling.

## What has to be true for $1M ARR in 18 months

Revenue ARR of $1,000,000 ÷ $48,000 = **21 customers**. At 0.56 per 1,000 visitors that needs about **37,500 visitors in 18 months, roughly 2,100 a month**, which is one decent launch plus steady SEO and community work. That is plausible, and I'd distrust it: the real risks are in the assumptions.

Things that must hold:
1. **A typical converting account really spends $5,000 a month.** If it is $1,500, I need about 70 customers, and the funnel above does not get there.
2. **Meterline can buy at 72% of list.** If the best commit it can get is 85%, margin falls from 10% to about −6% at a 20% discount, and the product is not viable at that discount.
3. **Trust.** One viral "the numbers were wrong" thread would cut conversion sharply, which is why PRICING_SOURCES.md and the honest "already efficient" verdict exist.
4. **Retention.** A 60% renewal rate is a guess. Customers can leave for a better price in days.

The honest takeaway: the tool is a cheap lead generator, but the business case depends on Meterline's purchase terms, which this assignment cannot tell me.
