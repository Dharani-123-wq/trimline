# CUSTOMER_CONVERSATIONS.md

Five short calls about paying for and choosing between LLM APIs, with people in my network. The notes below are from my own call notes. Where a line is shown as something a person said, it is how I wrote it down during the call, so the wording is close but not guaranteed word for word. People are named by initials and role only.

**Limits of this evidence, stated up front.** These are developers, a student, a working professional and an alumnus. Several were experimenting with Gemini and OpenAI rather than running a production workload, and I did not record anyone's monthly API spend. So the conversations tell me a lot about how people think about model choice and price transparency, and very little about what a team with a large bill would pay for. That gap is why the GTM and unit-economics documents treat willingness to pay as an assumption to test, not a finding.

Fields marked **TO FILL** are things only I know (dates, call length). I will fill them in before submitting.

---

## Conversation 1: A., developer, uses Gemini and OpenAI in personal and course projects
**Date and length:** TO FILL. **Monthly API spend:** not recorded (TO FILL).

**What was said:**
- "I've experimented with Gemini and OpenAI APIs for a few projects."
- A challenge is "understanding how much each API request costs. When the number of requests increases, the overall expense can become difficult to predict."
- On cheaper models: "For simple tasks, I don't think we always need the most powerful model. A cheaper alternative would be useful if the output quality is good."
- Wanted "a monthly cost calculator and recommendations comparing different models."

**What it told me:** The cost problem is prediction, not just price. A monthly figure per model is the thing they asked for first. The report already shows today's monthly spend, the optimised spend and a per-model monthly cost table, so this conversation confirmed that those should stay at the top rather than changing the design.

---

## Conversation 2: M., student building AI-based applications
**Date and length:** TO FILL. **Monthly API spend:** not recorded (TO FILL).

**What was said:**
- Has explored Gemini and OpenAI while "experimenting with AI-based applications."
- "As students, we have limited budgets. Sometimes we avoid testing applications extensively because API usage might become expensive."
- A useful optimiser "should show estimated costs before running the application and suggest affordable models."
- Would use a tool like this "especially if it explains why a particular model is recommended."

**What it told me:** Cost fear changes behaviour (less testing), which is a stronger point than "it is expensive". The explanation of each recommendation matters as much as the number. Each line of the report already carries a plain-English reason and a trade-off column. I read this call as a reason to keep that wording simple for beginners, and to keep the manual form readable without token maths.

---

## Conversation 3: G., builds AI applications
**Date and length:** TO FILL. **Monthly API spend:** not recorded (TO FILL).

**What was said:**
- Has used LLM APIs for application development.
- The biggest cost challenge: "Different models have different input and output prices. Comparing them manually takes time."
- On routing: "Simple classification tasks don't always require expensive models. Using different models for different tasks could reduce costs."
- Wanted "a comparison of current spending and optimised spending, with a breakdown of where savings come from."

**What it told me:** The manual comparison is the pain, and routing by task is something developers already believe in. The engine's routing lever and the savings-by-lever chart match what was asked for. The one thing to protect is the breakdown: each saving must be shown separately and add up to the total, which the cost engine's tests already enforce.

---

## Conversation 4: A.A., employee at a large consulting firm
**Date and length:** TO FILL. **Monthly API spend:** not recorded (TO FILL).

**What was said:**
- For AI at scale, "cost management becomes important", and model choice "should depend on the use case rather than always selecting the most powerful one."
- Companies should weigh "output quality, response time, security and cost. Cost alone shouldn't determine the model."
- Such a tool would be useful "if it provided transparent calculations and explained the trade-offs."
- Suggested including estimated monthly usage, cost comparisons and clear recommendations.

**What it told me:** The trust condition is transparency plus quality, not the cheapest answer. The report's trade-off column and the methodology page address this. Response time and security came up and are things the tool does **not** model; I now state plainly on the methodology page that only price and a class-level quality tier are considered.

---

## Conversation 5: R., alumnus working in development
**Date and length:** TO FILL. **Monthly API spend:** not recorded (TO FILL).

**What was said:**
- Has explored LLM-based development and different AI services.
- Developers struggle because "there are many models available, and understanding which one is suitable for a particular task can be confusing."
- Automatic recommendations would help "if a tool considers the task and expected quality."
- The extra feature wanted: price updates, "because provider pricing changes over time."

**What it told me:** Task and quality bar as inputs is the right shape. The unexpected request was about freshness: if the prices go stale, the whole tool is untrustworthy.

---

## What changed because of these conversations

| Call | Takeaway | What I did |
|---|---|---|
| R. | Prices change over time; the tool must show how current they are. | Added a "Keeping prices current" section to the methodology page: the date every price was last verified, a source link per row, the re-check process, the log of each re-check in `PRICING_SOURCES.md`, and a statement that unconfirmed prices are excluded. Commit: **TO FILL (paste the commit link after pushing)**. |
| A.A. | Quality, speed and security matter, not only cost. | The methodology page states that only price and class-level quality are modelled. Commit: **TO FILL if added, otherwise delete this row**. |
| A., G., M. | A monthly view, a savings breakdown and a plain explanation of each recommendation. | No change needed: the report already has these, and the calls confirmed they should stay prominent. |

## Pattern across the five
Four of the five (A., G., A.A., R.) said the right model depends on the task, which supports leading with task type and quality bar instead of a price table alone. Two (M., A.A.) tied their trust in a recommendation to seeing the reasoning, and R. asked for price updates, which is the same transparency concern about sources. None of them described a large bill in my notes, so I treat "teams spending $1,000+ a month will talk to a vendor" as untested.
