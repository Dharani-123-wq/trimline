# METRICS.md

## North Star: qualified reports per week

A **qualified report** is one with over $1,000 a month of modelled savings whose creator saved an email. It is the exact moment a stranger becomes a lead Meterline can sell to. I chose it over visitors (vanity), reports created (includes toy inputs), and daily actives (people use this a few times a year, so DAU is meaningless here).

## Three input metrics

1. **Visit → completed report rate.** If it is low the form is too hard or the AI intake is failing. Target 25%.
2. **Report → email rate for high-savings reports.** Tests whether the results page is convincing and the ask is fair. Target 25%.
3. **Share rate: reports opened by someone other than their creator, per report.** This is the growth loop. Target 0.3 external views per report (a k-factor proxy).

A fourth I watch but do not optimise: **report-correction rate**, the share of users who email to say a number is wrong. It must stay near zero.

## What I'd instrument first

Four events with a report id and no personal data: `form_started`, `report_created`, `report_viewed` (with a flag for whether the viewer is the creator, via a first-party cookie), and `lead_saved`. Also record on each AI intake call its outcome (ok, fallback reason), plus fields the user edited after the AI filled them in; that edit rate is the only real measure of intake accuracy. Server-side counts first, in the existing database, before adding any analytics tool. Cheap and privacy-friendly.

## What would make me change direction

- **Intake edit rate above 60% of AI-filled fields.** The AI intake is not saving effort; fix or drop it.
- **Completed reports are high but fewer than 10% of high-savings reports save an email for four weeks.** Trust problem: spend time on the sources and the honesty copy, not on traffic.
- **Median report savings under $100 a month.** The audience is hobbyists, not buyers. Move the channels toward teams with spend, or change the product.
- **Fewer than 0.1 external views per report.** The share loop does not work; redesign the share card before buying any attention.
- **Calls booked but under 10% close for two months.** The problem is Meterline's offer, not this tool.
