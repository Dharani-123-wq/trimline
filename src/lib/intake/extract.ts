import { buildSystemPrompt, buildUserMessage } from "./prompt";
import { IntakeResultSchema, intakeJsonSchema, type IntakeResult } from "./schema";

export type FallbackReason = "disabled" | "rate_limited" | "cap_reached" | "timeout" | "upstream" | "invalid";

export type ExtractOutcome =
  | { ok: true; result: IntakeResult; usage: { inputTokens: number; outputTokens: number } }
  | { ok: false; reason: FallbackReason; message: string };

export const FALLBACK_MESSAGES: Record<FallbackReason, string> = {
  disabled: "AI intake is switched off right now. Fill in the form below instead; the results are identical.",
  rate_limited: "You've used the AI intake a few times already. Please use the form below or try again later.",
  cap_reached: "AI intake has hit its daily budget. The manual form below works exactly the same.",
  timeout: "The AI took too long to answer. Please fill in the form below.",
  upstream: "The AI service is unavailable right now. Please fill in the form below.",
  invalid: "The AI returned something we couldn't trust, so we threw it away rather than guess. Please fill in the form below.",
};

export const INTAKE_MAX_OUTPUT_TOKENS = 1200;
export const INTAKE_TIMEOUT_MS = 12_000;
export const TOOL_NAME = "submit_workload";

interface ExtractDeps {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Calls the Anthropic Messages API with a forced tool call, then validates the arguments in code. */
export async function extractWorkload(description: string, deps: ExtractDeps): Promise<ExtractOutcome> {
  const doFetch = deps.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? INTAKE_TIMEOUT_MS);

  let res: Response;
  try {
    res = await doFetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": deps.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: deps.model,
        max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
        temperature: 0,
        system: buildSystemPrompt(),
        tools: [
          {
            name: TOOL_NAME,
            description: "Submit the structured workload lines extracted from the description.",
            input_schema: intakeJsonSchema(),
          },
        ],
        tool_choice: { type: "tool", name: TOOL_NAME },
        messages: [{ role: "user", content: buildUserMessage(description) }],
      }),
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return { ok: false, reason: aborted ? "timeout" : "upstream", message: FALLBACK_MESSAGES[aborted ? "timeout" : "upstream"] };
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) return { ok: false, reason: "upstream", message: FALLBACK_MESSAGES.upstream };

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  }
  return parseAnthropicBody(body);
}

interface AnthropicBody {
  content?: Array<{ type?: string; name?: string; input?: unknown }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

export function parseAnthropicBody(body: unknown): ExtractOutcome {
  const b = body as AnthropicBody | null;
  const block = b?.content?.find((c) => c?.type === "tool_use" && c?.name === TOOL_NAME);
  if (!block) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  const parsed = IntakeResultSchema.safeParse(block.input);
  if (!parsed.success) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  return {
    ok: true,
    result: parsed.data,
    usage: { inputTokens: b?.usage?.input_tokens ?? 0, outputTokens: b?.usage?.output_tokens ?? 0 },
  };
}
