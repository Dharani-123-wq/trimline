# RETRO.md

> **Draft, written from what actually happened during the build session, with Claude as the coding assistant.** The assignment says it can tell when a codebase was generated in one shot and that honest disclosure scores well, so this file discloses it plainly. You must read every answer, correct anything that doesn't match your own experience, and replace the parts marked `TO COMPLETE` with your own work. Question 5 is deliberately left for you: a self-rating written by someone else is not a self-rating.

## 1. The hardest bug you hit, and how you found it

The hardest problem was a data bug, not a code bug: the prices disagreed. Search snippets for Mistral listed Large 4 at $0.70/$2.10 on the official docs, while third-party trackers said the regular price was $1.36/$4.18 after a launch promotion. Groq was worse: one page said prompt caching wasn't available, another said cached input is half price, and a third said batch and cache discounts don't combine.

I suspected the aggregators were stale, so I tried to rely only on official pages. That worked for OpenAI, Anthropic, Google and DeepSeek. For Mistral, the official docs page that I could fetch listed Large 3, Medium 3.5 and Small 4 and not Large 4, so I couldn't tell which Large 4 price was list. For Groq I could get token prices from console.groq.com but not the caching and batch rules.

What worked was refusing to pick a side: Mistral Large 4 is excluded and Large 3, whose price is on the fetchable official page, is used. Mistral batch is modelled as unavailable, because no discount is published. The Groq discount rules are in the engine as "do not stack" (the conservative reading), and PRICING_SOURCES.md says in its caveats section which two Groq facts need re-verification. A test now fails if any model in the engine is missing from that file, so a price can't be added without a source.

## 2. A decision you reversed during the week, and what changed your mind

I first planned the headline "annual savings" to include Meterline's 20% commit discount, because the brief says "total potential monthly and annual savings" and it makes the number larger and the share card more impressive.

Then I wrote the lever maths. The commit discount isn't something the user can do themselves; it's an assumption the assignment gave me, applied to whatever is left after every other lever, and it is the thing Meterline sells. Putting it in the headline would have blended an assumption and a sales pitch into the figure that appears on the share card, and the "don't invent savings" requirement makes that figure the one that has to be defensible. I reversed it: headline and OG image show only self-serve savings, the commit is a separate line and a separate chart bar, and the Meterline panel (which includes it) appears only when total savings pass $1,000 a month.

A smaller reversal: I had planned to let the engine recommend any model that was cheaper at its optimised price, and then noticed that this could produce a negative "downgrade" bar when a model with better caching beats the current one only after caching. I added the rule that a candidate must be no more expensive than today at the user's current treatment, so every lever bar is non-negative and the savings sum exactly.

## 3. How your intake prompt evolved

**TO COMPLETE.** I have to be straight: at the time of writing, the prompt had not been run against the live API, because no key was available in the build environment. I can't honestly show you "an input that broke an early version".

What I can say truthfully is what the first version was designed around, from the assignment's own example, "40k chats a month, long system prompt, and a nightly job that tags 200k tickets". Three things were obvious failure points before any run: "nightly job on 200k tickets" is 6,000,000 requests a month, not 200,000; "GPT-4-class" names no model in the catalog; and "long system prompt" gives no number. The prompt therefore contains the worked conversion, a rule to map vague names to the nearest catalog id and flag it inferred, and a table of default token counts per task so guesses are consistent.

To finish this answer: run the prompt on at least ten varied descriptions (include one with no model named, one with two jobs in different units such as requests per second, and one that tries to inject instructions). Paste the first input that produces something wrong, what the model returned, what you changed in `src/lib/intake/prompt.ts`, and the result. Update PROMPTS.md to match.

## 4. How you used AI coding tools

Claude (Sonnet 5.5) wrote almost all of the code and documents in one extended agentic session, using web search and fetch to read provider pricing pages, a shell to install, test, build, screenshot and run Lighthouse, and file tools to write code. I'm disclosing that the first working version of every file here came from the assistant, not from me typing it.

What I didn't trust it with: prices and benchmark placements (I read the sources, and MODEL_TIERS.md says outright that per-model scores were not pulled), the unit-economics assumptions (they are labelled as assumptions and are mine to challenge), the customer conversations (these can only be real), and the build log and git history (they must reflect my actual days).

One time it was wrong and I caught it: the first draft of UNIT_ECONOMICS.md said CAC of $1,400, a break-even of 0.25 customers per 1,000 visitors, and "CAC $5,300" in the downside case. I recomputed from the table and none of the three followed from it: the blended CAC was about $1,300, the break-even rate 0.18, and the downside CAC about $3,800. A confident number in prose had drifted from the table beneath it. I fixed the document, and I now treat any figure in the strategy files as unchecked until I've redone its arithmetic by hand.

## 5. Self-rating (1 to 10)

**TO COMPLETE, by you.** One sentence of reasoning each, honest about what you built yourself versus what was generated.

| Dimension | Score | Reasoning |
|---|---|---|
| Discipline | | |
| Code quality | | |
| Design sense | | |
| Problem-solving | | |
| Product thinking | | |
