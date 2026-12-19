import { NextResponse } from "next/server";
import { z } from "zod";
import { FALLBACK_MESSAGES, INTAKE_MAX_OUTPUT_TOKENS, extractWorkload, resolveProvider, type FallbackReason } from "@/lib/intake/extract";
import { LIMITS as INPUT_LIMITS } from "@/lib/schema";
import { allow, clientKey, LIMITS, readJson } from "@/lib/server/guard";
import { reserveLlmBudget, worstCaseCallUsd } from "@/lib/server/spend";
import { getStore } from "@/lib/server/store";

export const runtime = "nodejs";
export const maxDuration = 20;

const Body = z.object({ text: z.string().trim().min(10).max(INPUT_LIMITS.maxDescription) });

function fallback(reason: FallbackReason, status = 200) {
  return NextResponse.json({ ok: false, reason, message: FALLBACK_MESSAGES[reason] }, { status });
}

export async function POST(req: Request) {
  const raw = await readJson(req, 8_000);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reason: "invalid_input", message: `Describe your workload in 10 to ${INPUT_LIMITS.maxDescription} characters.` },
      { status: 400 },
    );
  }

  const config = resolveProvider(process.env);
  if (!config || process.env.INTAKE_ENABLED === "false") return fallback("disabled");

  const store = getStore();
  if (!(await allow(store, "intake", clientKey(req.headers), LIMITS.intakePerHour))) return fallback("rate_limited", 429);

  const reserve = worstCaseCallUsd(parsed.data.text.length, INTAKE_MAX_OUTPUT_TOKENS);
  if (!(await reserveLlmBudget(store, reserve))) return fallback("cap_reached", 503);

  const outcome = await extractWorkload(parsed.data.text, config);
  if (!outcome.ok) return fallback(outcome.reason);

  return NextResponse.json({ ok: true, lines: outcome.result.lines, notes: outcome.result.notes });
}
