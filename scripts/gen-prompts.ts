/* Generates PROMPTS.md so the document can never drift from the code. Run: npx vite-node scripts/gen-prompts.ts */
import { writeFileSync } from "node:fs";
import { buildSystemPrompt, buildUserMessage } from "../src/lib/intake/prompt";
import { intakeJsonSchema } from "../src/lib/intake/schema";

const md = `# PROMPTS.md

The only LLM call in the product is **plain-English intake**: free text in, structured workload lines out. Cost maths and recommendations never touch an LLM.

- Model: \`claude-haiku-5-5\` (env \`INTAKE_MODEL\`), chosen because extraction is a small-model job and it keeps the worst-case cost of a call under $0.002.
- Gemini option: \`gemini-3.1-flash-lite\` via generateContent in JSON mode (\`responseMimeType: application/json\`), same prompt, with the JSON Schema appended to the system text. Added so the feature can run on a free key. It is only tested with mocked responses until someone runs it against the real API, and its output goes through the same Zod validation as the Anthropic path.
- Call shape (Anthropic path): Anthropic Messages API, \`temperature: 0\`, \`max_tokens: 1200\`, **forced tool call** (\`tool_choice\` = \`submit_workload\`) so the reply is arguments for a JSON schema, not prose.
- Validation: the tool arguments are parsed with Zod (\`src/lib/intake/schema.ts\`). Anything that fails is discarded and the UI falls back to the manual form with a message. We do not "repair" model output.
- Timeout 12 s. Description capped at 1,200 characters. Budget reserved before the call (see ARCHITECTURE.md).

## System prompt (generated from \`src/lib/intake/prompt.ts\`)

\`\`\`text
${buildSystemPrompt()}
\`\`\`

## User message template

\`\`\`text
${buildUserMessage("<the visitor's text, max 1,200 characters>")}
\`\`\`

## Output schema (JSON Schema generated from the Zod schema)

\`\`\`json
${JSON.stringify(intakeJsonSchema(), null, 2)}
\`\`\`

## Why it is written this way

- **Forced tool call over "reply in JSON".** Free-text JSON invites markdown fences, trailing commentary and truncated output. A tool call gives structured arguments and a failure mode we can detect (no tool_use block).
- **The catalog is injected into the prompt.** The model can only choose from real ids, and the Zod \`enum\` rejects anything else. A test asserts every catalog id appears in the prompt.
- **Per-field \`inferred\` flags.** The review step in the UI tags guesses as "AI guess" and clears the tag when the user edits the value. The brief requires inferred values to be marked, and a single "confidence" number would not say which field to look at.
- **Worked conversions in the rules** ("nightly job on 200k tickets = 6,000,000 a month"). Monthly-volume arithmetic is where extraction goes wrong; the example comes straight from the assignment brief.
- **Explicit defaults per task** so guesses are consistent and visible, instead of whatever the model feels like.
- **Untrusted-text rule and tag delimiters.** The description is user input; rule 9 and the \`<description>\` tags make prompt injection less likely. Injection cannot do real damage regardless: the output is schema-validated, shown to the user for review, and only feeds a deterministic calculator.
- **No company names in labels**, because labels appear on the public report.

## Considered and rejected

- Asking the LLM to also output costs or recommendations. Rejected: it would put non-deterministic, unverifiable numbers on the page.
- A second "repair" call when validation fails. Rejected: doubles cost and latency for a case the manual form already handles.
- Streaming the response. Rejected: the payload is a few hundred tokens and the UI needs the whole object to validate it.

## Honest status

This prompt has been unit-tested against mocked model responses (valid, invalid model id, out-of-range numbers, missing flags, no tool call, HTTP error, timeout; see TESTS.md) but **had not been run against the live API when this file was written**, because no API key was available in the build environment. This applies to both the Anthropic path and the Gemini path. Before submitting, run it live on at least 10 varied descriptions, and record any input that breaks it, with the fix, in this file and in RETRO.md question 3.
`;
writeFileSync("PROMPTS.md", md);
console.log("PROMPTS.md written");
