# GTM.md

## The exact target user

**Founding engineer or first "AI lead" at a seed to Series A startup (5 to 60 people) whose LLM API bill has just passed about $3,000 a month.** They picked one frontier model at launch, they own the cloud bill because nobody else does, and their CEO has begun asking why it keeps growing. Secondary user: a CTO at a 10 to 40 person agency or vertical-SaaS company reselling LLM features at thin margins.

## The moment they need this

A finance email or credit-card alert: the OpenAI or Anthropic invoice doubled again. Or a new feature (nightly summaries, bulk tagging) was just shipped and the first month's bill looked wrong. They search for things like "reduce openai api costs", "gpt-4o vs gpt-4o-mini cost for classification", "is prompt caching worth it", "cheapest llm for extraction", "llm cost calculator". They want a number to take to a standup, not a lecture.

## Where they spend time

- Hacker News (Show HN, and "Ask HN: how are you controlling LLM costs?" threads)
- X: the AI-engineer follow lists, replies under provider price-drop announcements
- r/LocalLLaMA, r/OpenAI, r/ClaudeAI, r/SaaS
- Latent Space Discord and newsletter, Ben's Bites, TLDR AI, The Pragmatic Engineer comments
- Indie Hackers and the "Build in Public" crowd, Y Combinator's Bookface (for founders who have access)
- Provider forums: OpenAI developer forum, Anthropic Discord, Groq and Together Discords, where "my bill is too high" posts appear weekly

## First 100 users in 30 days, no paid budget

**Week 1, ship and seed (target 25 users).** Post a "Show HN: I audited my own LLM bill and found 80% waste, here's the free tool" with my own real report linked as proof. Post the same report as an X thread with the shareable OG card. DM 20 founders I already know who run LLM features and ask for a 10-minute call: that doubles as the customer conversations.

**Week 2, answer demand that already exists (target 30).** Find 15 recent threads on r/LocalLLaMA, r/OpenAI, HN and Discords where someone asks how to cut their bill. Reply with a specific answer first (what caching would save on their stated numbers), the tool link second. No drive-by links.

**Week 3, comparison pages (target 20).** Publish five static pages targeting real searches: "GPT-4o vs Haiku cost for classification", "when prompt caching is not worth it", "batch API: which providers, how much". Each embeds the calculator pre-filled.

**Week 4, the loop (target 25).** Every report is shareable and the OG card shows the savings figure. Ask every user who sees over $1,000 a month in savings to post it, in return for a free manual review of their report by a human. Submit to Product Hunt with the best three user reports as the gallery.

## One channel only Meterline could use

Meterline runs a routing gateway, so it sees real traffic. It can offer an **"Audit this gateway's own traffic" button**: a customer connects a read-only usage export and Meterline pre-fills the exact workload, using real token counts instead of guesses. It can also email its existing gateway customers a quarterly "your prices changed, your savings changed" report built from this engine. Nobody who merely calls a public API can do that, and it turns a free tool into the first step of a sales motion with warm accounts.

## What good week-1 numbers look like

- 1,500 unique visitors (one HN front-page day, or three decent X threads)
- 35% start the form, 25% of visitors complete a report: about 375 reports
- 15% of reports saved by email: about 55 emails
- 8 to 12 reports showing over $1,000 a month in savings
- 3 or more sales calls booked, and 15 or more reports shared publicly
- Zero reports in which a user says the numbers are wrong. One such message is worth more attention than all the traffic.
