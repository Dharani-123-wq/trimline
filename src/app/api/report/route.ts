import { NextResponse } from "next/server";
import { buildReport } from "@/lib/engine/optimize";
import { WorkloadSchema } from "@/lib/schema";
import { checkLimit, UNAVAILABLE_MESSAGE, clientKey, LIMITS, newReportId, readJson } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const raw = await readJson(req, 20_000);
  const parsed = WorkloadSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, message: `Check your inputs: ${first?.path.join(".") || "form"} ${first?.message ?? "is invalid"}.` },
      { status: 400 },
    );
  }

  const store = getStore();
  const gate = await checkLimit(store, "report", clientKey(req.headers), LIMITS.reportPerHour);
  if (gate === "unavailable") return NextResponse.json({ ok: false, message: UNAVAILABLE_MESSAGE }, { status: 503 });
  if (gate === "limited") {
    return NextResponse.json({ ok: false, message: "Too many reports from this network. Try again in an hour." }, { status: 429 });
  }

  const lines = parsed.data.lines;
  const result = buildReport(lines);
  const id = newReportId();
  try {
    await store.saveReport({ id, inputs: { lines }, result, createdAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false, message: "We couldn't save your report. Please try again." }, { status: 503 });
  }
  return NextResponse.json({ ok: true, id });
}
