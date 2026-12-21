# RETRO.md

> **Written from what actually happened during the build, with Claude as the coding assistant, then reviewed by me.** The assignment says honest disclosure scores well, so this file discloses it plainly. Question 3 now rests on my own live tests. The scores in question 5 are drafts proposed from the facts: I must read each one and change it if it does not match how I honestly rate myself.

## 1. The hardest bug you hit, and how you found it

The hardest problem was a data bug, not a code bug: the prices disagreed. Search snippets for Mistral listed Large 4 at $0.70/$2.10 on the official docs, while third-party trackers said the regular price was $1.36/$4.18 after a launch promotion. Groq was worse: one page said prompt caching wasn't available, another said cached input is half price, and a third said batch and cache discounts don't combine.

I suspected the aggregators were stale, so I tried to rely only on official pages. That worked for OpenAI, Anthropic, Google and DeepSeek. For Mistral, the official docs page that I could fetch listed Large 3, Medium 3.5 and Small 4 and not Large 4, so I couldn't tell which Large 4 price was list. For Groq I could get token prices from console.groq.com but not the caching and batch rules.

What worked was refusing to pick a side: Mistral Large 4 is excluded and Large 3, whose price is on the fetchable official page, is used. Mistral batch is modelled as unavailable, because no discount is published. The Groq discount rules are in the engine as "do not stack" (the conservative reading), and PRICING_SOURCES.md says in its caveats section which two Groq facts need re-verification. A test now fails if any model in the engine is missing from that file, so a price can't be added without a source.

## 2. A decision you reversed during the week, and what changed your mind

I first planned the headline "annual savings" to include Meterline's 20% commit discount, because the brief says "total potential monthly and annual savings" and it makes the number larger and the share card more impressive.

Then I wrote the lever maths. The commit discount isn't something the user can do themselves; it's an assumption the assignment gave me, applied to whatever is left after every other lever, and it is the thing Meterline sells. Putting it in the headline would have blended an assumption and a sales pitch into the figure that appears on the share card, and the "don't invent savings" requirement makes that figure the one that has to be defensible. I reversed it: headline and OG image show only self-serve savings, the commit is a separate line and a separate chart bar, and the Meterline panel (which includes it) appears only when total savings pass $1,000 a month.

A smaller reversal: I had planned to let the engine recommend any model that was cheaper at its optimised price, and then noticed that this could produce a negative "downgrade" bar when a model with better caching beats the current one only after caching. I added the rule that a candidate must be no more expensive than today at the user's current treatment, so every lever bar is non-negative and the savings sum exactly.

## 3. How your intake prompt evolved

The first version was designed around the assignment's own example, "40k chats a month, long system prompt, and a nightly job that tags 200k tickets". Three things were obvious failure points before any run: "nightly job on 200k tickets" is 6,000,000 requests a month and not 200,000; a vague name such as "GPT-4-class" names no model in the catalog; and "long system prompt" gives no number. So the prompt contained a worked conversion, a rule to map vague names to the nearest catalog id and flag it as inferred, and a table of default token counts so guesses are consistent.

None of that had run against a real model. I could not afford Anthropic API credit, so on 2026-12-19 I added Google's free Gemini tier as an alternative provider and ran the intake live for the first time. The normal example ("a support chatbot on GPT-4o, about 30,000 chats a month, with a long system prompt") worked: it kept my 30,000 as stated and tagged the token counts it had guessed. The "200k tickets every night" example also came out right at 6,000,000 requests a month.

**The first input that broke it** was `hello ....`. The model returned a complete invented workload: "General chat assistant", GPT-4o, 1,000 requests a month, 1,500 and 350 tokens, with every field tagged "AI guess". It had followed my own rules, which told it to fill defaults for anything not stated. But a visitor could click through and receive a savings report for a workload that does not exist. The same thing happened for other vague inputs, and a two-workload input gave a nightly job at 30 requests a month, which was a guess dressed up as a number.

I fixed it in code, not only in the prompt, because a prompt rule can be ignored: a result is thrown away as "insufficient" unless, in at least one line, the visitor actually stated the model or the volume. The visitor then sees a message asking for those two things or pointing to the manual form. I also added a prompt rule telling the model not to invent a workload from nothing.

**The second failure** came from testing "Claude Sonnet" and "Gemini Flash" with no version. The form showed Claude Sonnet 5.5 and Gemini 3.5 Flash with no "AI guess" tag, so a model the AI had picked was presented as if I had stated it, and the model drives the savings figure. This one I found by comparing what I typed with what the form showed, not from an error. The fix is also in code: unless the exact model name, or its name without the vendor word, or its id appears in the visitor's text, the model field is forced to "AI guess", whatever the LLM claimed. The prompt now says a family name without a version is vague. A side effect, which I decided to accept: "we use Claude Sonnet for code review" with no volume is now rejected, because neither value was really stated.

After both fixes I re-ran four inputs on the deployed site (`hello ....`, Claude Sonnet without a version, Claude Sonnet 5.5, and an instruction-injection attempt) and each behaved as intended. I did not write down the exact inputs for some earlier tests, which is why the test log in PROMPTS.md says so instead of listing them.

What I learned: my unit tests with mocked model replies all passed while the real model still made two kinds of mistake, so passing tests said little about behaviour on real input. Each time, the real fix was a deterministic check after the model, not a stricter instruction before it. The Anthropic path of the intake has still never been run against the real API.

## 4. How you used AI coding tools

Claude (Sonnet 5.5) wrote almost all of the code and documents in one extended agentic session, using web search and fetch to read provider pricing pages, a shell to install, test, build, screenshot and run Lighthouse, and file tools to write code. I'm disclosing that the first working version of every file here came from the assistant, not from me typing it.

Its mocked-response tests all passed, but they did not catch the two intake failures described in question 3; I found those by typing odd inputs into the live site. It also walked me through deployment, but the secret-key and environment-variable mistakes (a real key pasted into a template file, a variable type Vercel refused) were mine to notice and fix, and the key had to be rotated.

What I didn't trust it with: prices and benchmark placements (I read the sources, and MODEL_TIERS.md says outright that per-model scores were not pulled), the unit-economics assumptions (they are labelled as assumptions and are mine to challenge), the customer conversations (these can only be real; I held the calls, and the assistant only formatted my notes into the document and was told not to add anything), and the build log and git history (they must reflect my actual days).

One time it was wrong and I caught it: the first draft of UNIT_ECONOMICS.md said CAC of $1,400, a break-even of 0.25 customers per 1,000 visitors, and "CAC $5,300" in the downside case. I recomputed from the table and none of the three followed from it: the blended CAC was about $1,300, the break-even rate 0.18, and the downside CAC about $3,800. A confident number in prose had drifted from the table beneath it. I fixed the document, and I now treat any figure in the strategy files as unchecked until I've redone its arithmetic by hand.

## 5. Self-rating (1 to 10)

**Draft scores, proposed from the record. Change any you disagree with; the honest number is the one I would defend if asked.**

| Dimension | Score | Reasoning |
|---|---|---|
| Discipline | 6 | I deployed, tested on the live site, and fixed real problems on the day they appeared. But the build log was drafted after the fact for several days, the commits cluster on a few days, and I lost time to folder and path mistakes that careful steps would have avoided. |
| Code quality | 7 | Pure, tested cost engine, validated inputs, secrets kept out of the repo, 54 passing tests and green CI. But I did not write the first version of the code myself, and the mocked tests missed real model behaviour until I tried it. |
| Design sense | 6 | The report is clear and passes accessibility checks (Lighthouse 100). The visual design is plain, and I did not iterate on it with real users watching. |
| Problem-solving | 7 | I traced a misleading "too many reports" error to the real cause (a database key format) and found two intake failures by testing, then fixed them at the right layer. I leaned on the assistant for the diagnosis more than I would like. |
| Product thinking | 6 | I removed the commit discount from the headline number and made the tool say "already efficient" when it is. But my five conversations were mostly with students and experimenters, none described a large bill, and willingness to pay is still untested. |
