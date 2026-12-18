import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { SPEND_BANDS } from "@/lib/schema";
import { sendAlertConfirmation, sendReportEmail } from "@/lib/server/email";
import { checkLimit, clientKey, UNAVAILABLE_MESSAGE, isReportId, LIMITS, readJson } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";

export const runtime = "nodejs";

const Body = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: z.string().trim().max(80).optional(),
  role: z.string().trim().max(60).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  reportId: z.string().refine(isReportId).optional(),
  kind: z.enum(["report", "price_alert"]),
  website: z.string().max(200).optional(), // honeypot: real users never fill this
});

export async function POST(req: Request) {
  const raw = await readJson(req, 4_000);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
  }
  const b = parsed.data;
  if (b.website) return NextResponse.json({ ok: true, emailed: false }); // bot: pretend success, store nothing

  const store = getStore();
  const ip = clientKey(req.headers);
  const emailKey = createHash("sha256").update(b.email).digest("hex").slice(0, 24);
  const gateIp = await checkLimit(store, "lead", ip, LIMITS.leadPerHour);
  const gateEmail = await checkLimit(store, "lead-email", emailKey, 3); // stops mail-bombing one address
  if (gateIp === "unavailable" || gateEmail === "unavailable") {
    return NextResponse.json({ ok: false, message: UNAVAILABLE_MESSAGE }, { status: 503 });
  }
  if (gateIp !== "ok" || gateEmail !== "ok") {
    return NextResponse.json({ ok: false, message: "Too many requests. Please try again later." }, { status: 429 });
  }

  let headline = "Your LLM cost report is ready";
  if (b.reportId) {
    const report = await store.getReport(b.reportId).catch(() => null);
    if (!report) return NextResponse.json({ ok: false, message: "That report no longer exists." }, { status: 404 });
    headline = report.result.headline;
  }

  try {
    await store.saveLead({
      reportId: b.reportId ?? null,
      email: b.email,
      company: b.company || undefined,
      role: b.role || undefined,
      spendBand: b.spendBand,
      kind: b.kind,
    });
  } catch {
    return NextResponse.json({ ok: false, message: "We couldn't save that. Please try again." }, { status: 503 });
  }

  let emailed = false;
  try {
    const r = b.kind === "report" && b.reportId ? await sendReportEmail(b.email, b.reportId, headline) : await sendAlertConfirmation(b.email);
    emailed = r.sent;
  } catch {
    emailed = false;
  }
  return NextResponse.json({ ok: true, emailed });
}
