import { CATALOG } from "../catalog";
import { buildSystemPrompt, buildUserMessage } from "./prompt";
import { IntakeResultSchema, intakeJsonSchema, type IntakeResult } from "./schema";

export type FallbackReason = "disabled" | "rate_limited" | "cap_reached" | "timeout" | "upstream" | "invalid" | "insufficient";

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
  insufficient:
    "We couldn't find a workload in that description. Tell us which model you use and roughly how many requests a month, or fill in the form below.",
};

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

/** True only if the visitor's text names this exact model (full name, name without the vendor word, or id). */
export function modelMentioned(description: string, modelId: string): boolean {
  const m = CATALOG.find((x) => x.id === modelId);
  if (!m) return false;
  const d = norm(description);
  const words = m.name.split(/\s+/);
  const withoutVendor = words.length > 1 ? norm(words.slice(1).join(" ")) : norm(m.name);
  return d.includes(norm(m.name)) || d.includes(withoutVendor) || d.includes(norm(m.id));
}

/**
 * The model may claim a value was "stated" when it only named a family ("Claude Sonnet", "Gemini Flash") and
 * picked a version itself. If the exact model is not in the visitor's text, force the guess tag.
 */
export function enforceModelHonesty(result: IntakeResult, description: string): IntakeResult {
  return {
    ...result,
    lines: result.lines.map((l) =>
      l.inferred.modelId || modelMentioned(description, l.modelId) ? l : { ...l, inferred: { ...l.inferred, modelId: true } },
    ),
  };
}

/**
 * A result is only worth showing if the visitor actually told us something to anchor on: the model they use
 * or their volume, in at least one line. Otherwise every field is a guess and we would be inventing a workload
 * (e.g. "hello ...." would come back as a GPT-4o chat bot at 1,000 requests a month).
 */
export function hasStatedAnchor(result: IntakeResult): boolean {
  return result.lines.some((l) => !l.inferred.modelId || !l.inferred.requestsPerMonth);
}

export const INTAKE_MAX_OUTPUT_TOKENS = 1200;
export const INTAKE_TIMEOUT_MS = 12_000;
export const TOOL_NAME = "submit_workload";

export type IntakeProvider = "anthropic" | "gemini";

export const DEFAULT_MODELS: Record<IntakeProvider, string> = {
  anthropic: "claude-haiku-5-5",
  gemini: "gemini-3.1-flash-lite",
};

interface ExtractDeps {
  apiKey: string;
  model: string;
  /** Defaults to "anthropic". */
  provider?: IntakeProvider;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Picks the provider from env: an explicit INTAKE_PROVIDER wins, otherwise whichever key is set (Anthropic first). */
export function resolveProvider(env: Record<string, string | undefined>): { provider: IntakeProvider; apiKey: string; model: string } | null {
  const forced = env.INTAKE_PROVIDER;
  const order: IntakeProvider[] = forced === "gemini" ? ["gemini"] : forced === "anthropic" ? ["anthropic"] : ["anthropic", "gemini"];
  for (const provider of order) {
    const apiKey = provider === "anthropic" ? env.ANTHROPIC_API_KEY : env.GEMINI_API_KEY;
    if (apiKey) return { provider, apiKey, model: env.INTAKE_MODEL || DEFAULT_MODELS[provider] };
  }
  return null;
}

/** Calls the configured provider, then validates the output in code. Anything that fails validation is discarded. */
export async function extractWorkload(description: string, deps: ExtractDeps): Promise<ExtractOutcome> {
  return deps.provider === "gemini" ? extractWithGemini(description, deps) : extractWithAnthropic(description, deps);
}

/** Anthropic Messages API with a forced tool call. */
async function extractWithAnthropic(description: string, deps: ExtractDeps): Promise<ExtractOutcome> {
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
  return parseAnthropicBody(body, description);
}

interface AnthropicBody {
  content?: Array<{ type?: string; name?: string; input?: unknown }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

export function parseAnthropicBody(body: unknown, description?: string): ExtractOutcome {
  const b = body as AnthropicBody | null;
  const block = b?.content?.find((c) => c?.type === "tool_use" && c?.name === TOOL_NAME);
  if (!block) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  const parsed = IntakeResultSchema.safeParse(block.input);
  if (!parsed.success) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  const data = description ? enforceModelHonesty(parsed.data, description) : parsed.data;
  if (!hasStatedAnchor(data)) return { ok: false, reason: "insufficient", message: FALLBACK_MESSAGES.insufficient };
  return {
    ok: true,
    result: data,
    usage: { inputTokens: b?.usage?.input_tokens ?? 0, outputTokens: b?.usage?.output_tokens ?? 0 },
  };
}


const GEMINI_MAX_OUTPUT_TOKENS = 4000; // Gemini 3 models can spend output tokens on thinking, so leave headroom.

/** Gemini generateContent in JSON mode. The schema is given in the prompt and enforced by Zod afterwards. */
async function extractWithGemini(description: string, deps: ExtractDeps): Promise<ExtractOutcome> {
  const doFetch = deps.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? INTAKE_TIMEOUT_MS);
  const system = `${buildSystemPrompt()}\n\nReply with one JSON object only, no markdown, matching this JSON Schema exactly:\n${JSON.stringify(intakeJsonSchema())}`;

  let res: Response;
  try {
    res = await doFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(deps.model)}:generateContent`, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", "x-goog-api-key": deps.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: buildUserMessage(description) }] }],
        generationConfig: { temperature: 0, maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS, responseMimeType: "application/json" },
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
  return parseGeminiBody(body, description);
}

interface GeminiBody {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
}

export function parseGeminiBody(body: unknown, description?: string): ExtractOutcome {
  const b = body as GeminiBody | null;
  const parts = b?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => typeof p?.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim();
  if (!text) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  }
  const parsed = IntakeResultSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "invalid", message: FALLBACK_MESSAGES.invalid };
  const data = description ? enforceModelHonesty(parsed.data, description) : parsed.data;
  if (!hasStatedAnchor(data)) return { ok: false, reason: "insufficient", message: FALLBACK_MESSAGES.insufficient };
  return {
    ok: true,
    result: data,
    usage: { inputTokens: b?.usageMetadata?.promptTokenCount ?? 0, outputTokens: b?.usageMetadata?.candidatesTokenCount ?? 0 },
  };
}
