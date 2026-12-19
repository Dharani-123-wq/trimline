import { describe, expect, it, vi } from "vitest";
import { enforceModelHonesty, extractWorkload, hasStatedAnchor, modelMentioned, parseAnthropicBody, parseGeminiBody, resolveProvider, TOOL_NAME } from "@/lib/intake/extract";
import { IntakeResultSchema } from "@/lib/intake/schema";
import { buildSystemPrompt } from "@/lib/intake/prompt";
import { MODEL_IDS } from "@/lib/catalog";

const inferred = { modelId: true, requestsPerMonth: false, avgInputTokens: true, avgOutputTokens: true, task: false, quality: true, repeatedPrefixShare: true, batchableShare: false };
const goodLine = {
  label: "Support bot",
  modelId: "gpt-4o",
  requestsPerMonth: 40000,
  avgInputTokens: 3000,
  avgOutputTokens: 400,
  task: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferred,
};
const good = { lines: [goodLine], notes: "Assumed 3k input tokens." };
const body = (input: unknown) => ({ content: [{ type: "tool_use", name: TOOL_NAME, input }], usage: { input_tokens: 900, output_tokens: 200 } });
const okFetch = (b: unknown) => vi.fn(async () => new Response(JSON.stringify(b), { status: 200 })) as unknown as typeof fetch;

describe("intake schema validation", () => {
  it("accepts a well-formed extraction", () => {
    expect(IntakeResultSchema.safeParse(good).success).toBe(true);
  });

  it("rejects a model id that is not in the catalog", () => {
    expect(IntakeResultSchema.safeParse({ ...good, lines: [{ ...goodLine, modelId: "gpt-4-turbo-hallucinated" }] }).success).toBe(false);
  });

  it("rejects out-of-range numbers, fractional counts and shares above 1", () => {
    for (const bad of [{ requestsPerMonth: -5 }, { avgInputTokens: 1e9 }, { requestsPerMonth: 10.5 }, { repeatedPrefixShare: 1.5 }, { task: "poetry" }]) {
      expect(IntakeResultSchema.safeParse({ ...good, lines: [{ ...goodLine, ...bad }] }).success).toBe(false);
    }
  });

  it("rejects missing inferred flags (every value must say whether it was guessed)", () => {
    const { inferred: _omit, ...noFlags } = goodLine;
    void _omit;
    expect(IntakeResultSchema.safeParse({ ...good, lines: [noFlags] }).success).toBe(false);
  });

  it("rejects an empty or oversized line list", () => {
    expect(IntakeResultSchema.safeParse({ ...good, lines: [] }).success).toBe(false);
    expect(IntakeResultSchema.safeParse({ ...good, lines: Array(9).fill(goodLine) }).success).toBe(false);
  });
});

describe("intake extraction and fallback", () => {
  it("returns validated lines and token usage on success", async () => {
    const out = await extractWorkload("x".repeat(20), { apiKey: "k", model: "m", fetchImpl: okFetch(body(good)) });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.usage).toEqual({ inputTokens: 900, outputTokens: 200 });
  });

  it("falls back (invalid) when the model returns data that fails the schema", async () => {
    const out = await extractWorkload("x".repeat(20), { apiKey: "k", model: "m", fetchImpl: okFetch(body({ lines: [{ ...goodLine, modelId: "nope" }], notes: "" })) });
    expect(out).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("falls back (invalid) when there is no tool call at all", () => {
    expect(parseAnthropicBody({ content: [{ type: "text", text: "Sure! Here is your JSON" }] })).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("falls back (upstream) on an HTTP error and (timeout) when the call hangs", async () => {
    const err = vi.fn(async () => new Response("boom", { status: 500 })) as unknown as typeof fetch;
    expect(await extractWorkload("x".repeat(20), { apiKey: "k", model: "m", fetchImpl: err })).toMatchObject({ ok: false, reason: "upstream" });
    const hang = vi.fn((_u: unknown, init?: RequestInit) => new Promise<Response>((_res, rej) => init?.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }))))) as unknown as typeof fetch;
    expect(await extractWorkload("x".repeat(20), { apiKey: "k", model: "m", fetchImpl: hang, timeoutMs: 20 })).toMatchObject({ ok: false, reason: "timeout" });
  });

  it("lists every catalog model id in the system prompt so the LLM cannot invent one", () => {
    const p = buildSystemPrompt();
    for (const id of MODEL_IDS) expect(p).toContain(id);
  });
});

describe("Gemini provider (free-tier option)", () => {
  const geminiBody = (text: string) => ({
    candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { promptTokenCount: 1100, candidatesTokenCount: 250 },
  });
  const gem = { apiKey: "k", model: "gemini-3.1-flash-lite", provider: "gemini" as const };

  it("accepts valid JSON text, validates it, and reports usage", async () => {
    const out = await extractWorkload("x".repeat(20), { ...gem, fetchImpl: okFetch(geminiBody(JSON.stringify(good))) });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.usage).toEqual({ inputTokens: 1100, outputTokens: 250 });
  });

  it("sends the key in a header, never in the URL, and asks for JSON", async () => {
    const f = okFetch(geminiBody(JSON.stringify(good)));
    await extractWorkload("x".repeat(20), { ...gem, fetchImpl: f });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/models/gemini-3.1-flash-lite:generateContent");
    expect(url).not.toContain("key=");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("k");
    expect(JSON.parse(init.body as string).generationConfig.responseMimeType).toBe("application/json");
  });

  it("discards output that is not JSON, fails the schema, or is empty", () => {
    expect(parseGeminiBody(geminiBody("Sure! Here you go"))).toMatchObject({ ok: false, reason: "invalid" });
    expect(parseGeminiBody(geminiBody(JSON.stringify({ lines: [{ ...goodLine, modelId: "made-up" }], notes: "" })))).toMatchObject({ ok: false, reason: "invalid" });
    expect(parseGeminiBody({ candidates: [] })).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("ignores thinking parts and joins split text parts", () => {
    const text = JSON.stringify(good);
    const body = { candidates: [{ content: { parts: [{ text: "reasoning...", thought: true }, { text: text.slice(0, 10) }, { text: text.slice(10) }] } }] };
    expect(parseGeminiBody(body).ok).toBe(true);
  });

  it("falls back (upstream) on a 429 from the free tier", async () => {
    const limited = vi.fn(async () => new Response("quota", { status: 429 })) as unknown as typeof fetch;
    expect(await extractWorkload("x".repeat(20), { ...gem, fetchImpl: limited })).toMatchObject({ ok: false, reason: "upstream" });
  });
});

describe("provider selection", () => {
  it("is off with no keys, prefers Anthropic when both exist, and honours INTAKE_PROVIDER", () => {
    expect(resolveProvider({})).toBeNull();
    expect(resolveProvider({ GEMINI_API_KEY: "g" })).toMatchObject({ provider: "gemini", model: "gemini-3.1-flash-lite" });
    expect(resolveProvider({ ANTHROPIC_API_KEY: "a", GEMINI_API_KEY: "g" })).toMatchObject({ provider: "anthropic", model: "claude-haiku-5-5" });
    expect(resolveProvider({ ANTHROPIC_API_KEY: "a", GEMINI_API_KEY: "g", INTAKE_PROVIDER: "gemini" })).toMatchObject({ provider: "gemini" });
    expect(resolveProvider({ GEMINI_API_KEY: "g", INTAKE_PROVIDER: "anthropic" })).toBeNull();
  });
});

describe("vague input is rejected instead of inventing a workload", () => {
  const allGuessed = { modelId: true, requestsPerMonth: true, avgInputTokens: true, avgOutputTokens: true, task: true, quality: true, repeatedPrefixShare: true, batchableShare: true };
  const invented = { lines: [{ ...goodLine, label: "General chat assistant", requestsPerMonth: 1000, inferred: allGuessed }], notes: "No workload described." };

  it("treats a result where neither model nor volume was stated as insufficient (the 'hello ....' case)", () => {
    expect(hasStatedAnchor(IntakeResultSchema.parse(invented))).toBe(false);
    expect(parseAnthropicBody(body(invented))).toMatchObject({ ok: false, reason: "insufficient" });
    expect(parseGeminiBody({ candidates: [{ content: { parts: [{ text: JSON.stringify(invented) }] } }] })).toMatchObject({ ok: false, reason: "insufficient" });
  });

  it("accepts a result when the visitor stated the model or the volume", () => {
    const statedModel = { ...goodLine, inferred: { ...allGuessed, modelId: false } };
    const statedVolume = { ...goodLine, inferred: { ...allGuessed, requestsPerMonth: false } };
    expect(hasStatedAnchor(IntakeResultSchema.parse({ lines: [statedModel], notes: "" }))).toBe(true);
    expect(hasStatedAnchor(IntakeResultSchema.parse({ lines: [statedVolume], notes: "" }))).toBe(true);
  });

  it("accepts multi-line results if any one line is anchored", () => {
    const vague = { ...goodLine, inferred: allGuessed };
    expect(hasStatedAnchor(IntakeResultSchema.parse({ lines: [vague, goodLine], notes: "" }))).toBe(true);
  });

  it("the system prompt tells the model not to invent a workload from nothing", () => {
    expect(buildSystemPrompt()).toContain("do not invent one");
  });
});

describe("model names the visitor did not actually give are tagged as guesses", () => {
  const stated = { ...inferred, modelId: false, requestsPerMonth: false };
  const sonnet = { ...goodLine, modelId: "claude-sonnet-5-5", inferred: stated };

  it("recognises exact mentions in several spellings", () => {
    expect(modelMentioned("We run GPT-4o for support", "gpt-4o")).toBe(true);
    expect(modelMentioned("we use claude sonnet 5.5 daily", "claude-sonnet-5-5")).toBe(true);
    expect(modelMentioned("Sonnet 5.5 for review", "claude-sonnet-5-5")).toBe(true);
    expect(modelMentioned("deepseek v4.1 flash batch jobs", "deepseek-v4-1-flash")).toBe(true);
  });

  it("does not count a bare family name as a mention (Claude Sonnet, Gemini Flash)", () => {
    expect(modelMentioned("We use Claude Sonnet for code review", "claude-sonnet-5-5")).toBe(false);
    expect(modelMentioned("Summarise tickets with Gemini Flash", "gemini-3-5-flash")).toBe(false);
  });

  it("forces the guess tag when the model claimed 'stated' but the text only names a family", () => {
    const out = enforceModelHonesty(IntakeResultSchema.parse({ lines: [sonnet], notes: "" }), "We use Claude Sonnet for code review, 5000 PRs a month");
    expect(out.lines[0]!.inferred.modelId).toBe(true);
    expect(out.lines[0]!.inferred.requestsPerMonth).toBe(false); // unrelated fields are left alone
  });

  it("keeps the 'stated' tag when the exact model is in the text", () => {
    const out = enforceModelHonesty(IntakeResultSchema.parse({ lines: [sonnet], notes: "" }), "We use Claude Sonnet 5.5, 5000 requests a month");
    expect(out.lines[0]!.inferred.modelId).toBe(false);
  });

  it("applies end to end, and still rejects when nothing else was stated either", async () => {
    const vagueVolume = { ...sonnet, inferred: { ...stated, requestsPerMonth: true } };
    const out = await extractWorkload("We use Claude Sonnet for code review", { apiKey: "k", model: "m", fetchImpl: okFetch(body({ lines: [vagueVolume], notes: "" })) });
    expect(out).toMatchObject({ ok: false, reason: "insufficient" });
    const withVolume = await extractWorkload("We use Claude Sonnet for code review, 5000 PRs a month", { apiKey: "k", model: "m", fetchImpl: okFetch(body({ lines: [sonnet], notes: "" })) });
    expect(withVolume.ok).toBe(true);
    if (withVolume.ok) expect(withVolume.result.lines[0]!.inferred.modelId).toBe(true);
  });
});
