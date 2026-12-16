import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLink } from "@/components/CopyLink";
import { LeadForm } from "@/components/LeadForm";
import { LeverChart } from "@/components/LeverChart";
import { getModel, PROVIDER_LABELS } from "@/lib/catalog";
import { QUALITY_LABEL, TASK_LABEL } from "@/lib/engine/optimize";
import { usd, usdWhole } from "@/lib/format";
import { TIER_LABEL } from "@/lib/tiers";
import { siteUrl } from "@/lib/server/email";
import { isReportId } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";
import type { LineResult } from "@/lib/types";

export const dynamic = "force-dynamic";

async function load(id: string) {
  if (!isReportId(id)) return null;
  try {
    return await getStore().getReport(id);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = await load(id);
  if (!r) return { title: "Report not found | Trimline", robots: { index: false } };
  const t = r.result.totals;
  const title = r.result.alreadyEfficient ? "This LLM setup is already efficient | Trimline" : `Could save ${usdWhole(t.selfServeSavingsAnnual)}/yr on LLM costs | Trimline`;
  const description = `${usdWhole(t.currentMonthly)}/mo today → ${usdWhole(t.optimisedMonthly)}/mo optimised across ${r.result.lines.length} workload line${r.result.lines.length === 1 ? "" : "s"}. Free audit, no login.`;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, url: `${siteUrl()}/r/${id}`, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

function Stat({ label, value, tone, sub }: { label: string; value: string; tone: "spend" | "save" | "ink"; sub?: string }) {
  const color = tone === "spend" ? "text-spend" : tone === "save" ? "text-save" : "text-ink";
  return (
    <div className="rounded-2xl border border-rule bg-card p-5 sm:p-6">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className={`num font-display mt-2 text-4xl font-bold sm:text-5xl ${color}`}>{value}</p>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}

function LineBlock({ r, i }: { r: LineResult; i: number }) {
  const cur = getModel(r.line.modelId);
  const tgt = getModel(r.targetModelId);
  const saved = r.currentMonthly - r.optimisedMonthly;
  const title = r.line.label || `Line ${i + 1}`;
  return (
    <article className="rounded-2xl border border-rule bg-card p-5 sm:p-6" aria-labelledby={`line-${i}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`line-${i}`} className="font-display text-xl font-bold">{title}</h3>
        <p className="text-sm text-muted">{TASK_LABEL[r.line.task]} · {QUALITY_LABEL[r.line.quality]} · <span className="num">{r.line.requestsPerMonth.toLocaleString("en-US")}</span> req/mo</p>
      </div>
      <div className="mt-4 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-xl bg-spend-soft p-4">
          <p className="text-xs font-semibold uppercase tracking-wider">Today</p>
          <p className="font-semibold">{cur.name}</p>
          <p className="num text-2xl font-bold text-spend">{usd(r.currentMonthly)}<span className="text-sm font-medium">/mo</span></p>
        </div>
        <span aria-hidden="true" className="hidden text-2xl sm:block">→</span>
        <div className="rounded-xl bg-save-soft p-4">
          <p className="text-xs font-semibold uppercase tracking-wider">Recommended</p>
          <p className="font-semibold">
            {tgt.name}
            {r.routing && <span className="font-normal"> + {getModel(r.routing.routerModelId).name} for easy requests</span>}
          </p>
          <p className="num text-2xl font-bold text-save">{usd(r.optimisedMonthly)}<span className="text-sm font-medium">/mo</span></p>
        </div>
      </div>
      <p className="mt-4">
        {r.status !== "below_bar" && <strong className="num">{saved > 0.005 ? `Saves ${usd(saved)}/mo. ` : "No meaningful saving. "}</strong>}
        {r.reason}
      </p>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="pb-2 text-left font-semibold">Top options for this line</caption>
          <thead>
            <tr className="border-b border-rule text-muted">
              <th scope="col" className="py-2 pr-3 font-medium">Model</th>
              <th scope="col" className="py-2 pr-3 font-medium">Price per 1M (in / out)</th>
              <th scope="col" className="py-2 pr-3 font-medium">Quality tier</th>
              <th scope="col" className="py-2 pr-3 font-medium">Monthly</th>
              <th scope="col" className="py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {r.options.map((o) => (
              <tr key={o.modelId} className="border-b border-rule/60 align-top">
                <th scope="row" className="py-2 pr-3 font-semibold">
                  {o.name}
                  <span className="block text-xs font-normal text-muted">{PROVIDER_LABELS[o.provider]}{o.isCurrent ? " · your current model" : ""}{o.isTarget && !o.isCurrent ? " · recommended" : ""}</span>
                </th>
                <td className="num py-2 pr-3">${o.inputPerM.toFixed(o.inputPerM < 1 ? 3 : 2)} / ${o.outputPerM.toFixed(o.outputPerM < 1 ? 3 : 2)}</td>
                <td className="py-2 pr-3">{TIER_LABEL[o.tier]}</td>
                <td className="num py-2 pr-3 font-semibold">{usd(o.monthlyCost)}</td>
                <td className="py-2 text-muted">{o.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Monthly figures include caching and batch where they apply, before routing and the Meterline commit.</p>
    </article>
  );
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await load(id);
  if (!stored) notFound();
  const rep = stored.result;
  const t = rep.totals;
  const url = `${siteUrl()}/r/${id}`;
  const booking = process.env.NEXT_PUBLIC_BOOKING_URL || "mailto:hello@meterline.example?subject=LLM%20capacity%20call";
  const shareText = rep.alreadyEfficient ? "I audited my LLM stack: already efficient." : `My LLM stack could save ${usdWhole(t.selfServeSavingsAnnual)}/yr. Free audit:`;

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-5 pt-4">
      <section aria-labelledby="h">
        <p className="text-sm font-semibold uppercase tracking-widest text-save">Your LLM cost report</p>
        <h1 id="h" className="font-display mt-2 text-4xl font-bold leading-tight sm:text-5xl">{rep.headline}</h1>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Stat label="Spend today" value={`${usdWhole(t.currentMonthly)}/mo`} tone="spend" />
          <Stat label="Optimised" value={`${usdWhole(t.optimisedMonthly)}/mo`} tone="ink" sub="what you can do yourself" />
          <Stat label="Annual savings" value={usdWhole(t.selfServeSavingsAnnual)} tone="save" sub={`${usdWhole(t.selfServeSavingsMonthly)} a month`} />
        </div>
        <p className="mt-3 text-sm text-muted">Prices checked {rep.pricingCheckedOn}. Estimates, not quotes: test any switch on your own prompts first.</p>
      </section>

      {rep.verdict === "high" && (
        <section aria-labelledby="mc" className="rounded-2xl border-2 border-commit bg-commit-soft p-6 sm:p-8">
          <h2 id="mc" className="font-display text-2xl font-bold sm:text-3xl">
            Capture {usdWhole(t.totalSavingsAnnual)} a year with Meterline
          </h2>
          <p className="mt-2 max-w-2xl">
            {rep.alreadyEfficient
              ? "Your setup is already efficient, so the remaining lever is price. "
              : "On top of the changes above, "}
            Meterline&apos;s committed capacity is modelled here as a flat 20% off, worth another <strong className="num">{usdWhole(t.committedSavingsMonthly)}/mo</strong>. Its routing gateway can also apply the changes above for you.
          </p>
          <a className="btn btn-primary mt-4" href={booking}>Talk to Meterline</a>
        </section>
      )}

      {(rep.verdict === "low" || rep.alreadyEfficient) && (
        <section aria-labelledby="ef" className="rounded-2xl border border-rule bg-card p-6 sm:p-8">
          <h2 id="ef" className="font-display text-2xl font-bold">
            {rep.verdict === "low" ? "There isn't much to save here, and we won't pretend otherwise." : "You're already close to the floor."}
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            {rep.verdict === "low"
              ? `At this volume the savings come to about ${usdWhole(t.totalSavingsMonthly)} a month, which isn't worth a migration.`
              : "The levers we can model move your bill by under 5%."} Prices change often. We can email you when a change makes switching worthwhile for your stack.
          </p>
          <div className="mt-4 max-w-md">
            <LeadForm reportId={id} kind="price_alert" showCall={false} bookingUrl={booking} />
          </div>
        </section>
      )}

      <section aria-labelledby="ch">
        <h2 id="ch" className="font-display text-2xl font-bold">Where the savings come from</h2>
        <div className="mt-4 rounded-2xl border border-rule bg-card p-4 sm:p-6">
          <LeverChart totals={t} />
        </div>
      </section>

      <section aria-labelledby="ln" className="space-y-5">
        <h2 id="ln" className="font-display text-2xl font-bold">Line by line</h2>
        {rep.lines.map((r, i) => (
          <LineBlock key={r.line.id} r={r} i={i} />
        ))}
      </section>

      <section aria-labelledby="sv" className="grid gap-6 rounded-2xl border border-rule bg-card p-6 sm:p-8 md:grid-cols-2">
        <div>
          <h2 id="sv" className="font-display text-2xl font-bold">Save this report</h2>
          <p className="mt-2 text-muted">We&apos;ll email you the link. {rep.verdict === "high" ? "You'll also get the option to book a call." : ""}</p>
          <div className="mt-5"><CopyLink url={url} text={shareText} /></div>
        </div>
        <LeadForm reportId={id} kind="report" showCall={rep.verdict === "high"} bookingUrl={booking} />
      </section>

      <p className="text-sm text-muted">
        How this was calculated: <Link className="underline underline-offset-4" href="/methodology">levers, assumptions and sources</Link>. <Link className="underline underline-offset-4" href="/">Run another audit</Link>.
      </p>
    </div>
  );
}
