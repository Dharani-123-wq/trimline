import type { Metadata } from "next";
import { CATALOG, PRICING_CHECKED_ON, PROVIDER_LABELS } from "@/lib/catalog";
import { COMMIT_DISCOUNT, MAX_CACHE_HIT_RATE, MIN_CACHE_PREFIX_TOKENS } from "@/lib/engine/cost";
import { ROUTER_CLASSIFIER_TOKENS, ROUTING_EASY_SHARE, ROUTING_QUALITY_FACTOR } from "@/lib/tiers";

export const metadata: Metadata = { title: "Methodology | Trimline", description: "How Trimline calculates LLM savings: levers, order, assumptions and sources." };

export default function Methodology() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-5 pt-4 leading-relaxed">
      <h1 className="font-display text-4xl font-bold">How the numbers work</h1>
      <p className="text-muted">
        Every cost and recommendation is plain deterministic code. An AI model is used for exactly one thing: turning your free-text description into form fields you then review. Prices last checked {PRICING_CHECKED_ON}.
      </p>

      <section>
        <h2 className="font-display text-2xl font-bold">The order levers are applied, and why</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-6">
          <li><strong>Cheaper model.</strong> The cheapest model whose quality tier meets your stated bar for that task. Choosing the model first matters because caching and batch rates differ per model.</li>
          <li><strong>Routing.</strong> A share of easy requests goes to a small model; the rest stay on the model from step 1. Assumed easy share by task: {Object.entries(ROUTING_EASY_SHARE).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(", ")}; halved if you need frontier quality, zero if you already want the cheapest. A {ROUTER_CLASSIFIER_TOKENS.input}-token classifier call is charged on every request.</li>
          <li><strong>Prompt caching.</strong> Applied to the models left after steps 1 and 2, never to a model you were told to drop. Uses each provider&apos;s real cache read and write prices, a hit rate derived from your request volume and the cache lifetime (capped at {MAX_CACHE_HIT_RATE * 100}%), and only for prefixes of at least {MIN_CACHE_PREFIX_TOKENS.toLocaleString("en-US")} tokens. Gemini storage fees are included.</li>
          <li><strong>Batch.</strong> Applied to the share of requests that can wait 24h, on providers with a batch API. Where a provider says batch and cache discounts don&apos;t combine (Groq), we use whichever is cheaper, not both.</li>
          <li><strong>Meterline commit.</strong> A flat {COMMIT_DISCOUNT * 100}% off, an assumption for this tool, applied last to what remains after steps 1 to 4. Headline numbers exclude it so they only count what you can do yourself.</li>
        </ol>
        <p className="mt-3">Each step&apos;s saving is the difference between the cost before and after it, so the lever amounts always add up to the total. If your current model is already the cheapest that meets your bar, we say so.</p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">Assumptions to know about</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Baseline spend is list price with no caching or batch, unless you tick that you already use them.</li>
          <li>Token counts are assumed equal across providers. Real tokenizers differ by roughly 10 to 30%.</li>
          <li>Models in preview and older-generation models are never recommended, though you can select them as your current model.</li>
          <li>Routing split: {Object.entries(ROUTING_QUALITY_FACTOR).map(([k, v]) => `${k} x${v}`).join(", ")}. These are assumptions, not measurements of your traffic.</li>
          <li>DeepSeek prices are blended for its peak hours (weekdays 01:00 to 04:00 and 06:00 to 10:00 UTC, double price), about +21%.</li>
          <li>Short-context prices only. Prompts are capped at 100,000 tokens.</li>
          <li>Only price and a class-level quality tier are modelled. Response time, rate limits, data residency, security and compliance are not, so check them before switching.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">Prices in the engine</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="num w-full min-w-[560px] border-collapse text-left text-sm">
            <caption className="sr-only">List prices per million tokens</caption>
            <thead>
              <tr className="border-b border-rule text-muted">
                <th scope="col" className="py-2 pr-3 font-medium">Model</th>
                <th scope="col" className="py-2 pr-3 font-medium">Input</th>
                <th scope="col" className="py-2 pr-3 font-medium">Output</th>
                <th scope="col" className="py-2 pr-3 font-medium">Cache read</th>
                <th scope="col" className="py-2 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {CATALOG.map((m) => (
                <tr key={m.id} className="border-b border-rule/60">
                  <th scope="row" className="py-1.5 pr-3 font-medium">{m.name}<span className="block text-xs font-normal text-muted">{PROVIDER_LABELS[m.provider]}</span></th>
                  <td className="pr-3">${m.inputPerM}</td>
                  <td className="pr-3">${m.outputPerM}</td>
                  <td className="pr-3">{m.cacheReadPerM !== undefined ? `$${m.cacheReadPerM}` : "n/a"}</td>
                  <td><a className="underline underline-offset-4" href={m.sourceUrl}>pricing page</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">Keeping prices current</h2>
        <p className="mt-3 text-sm text-muted">Provider prices change often, so every number here has a date and a source you can open.</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
          <li>The whole table was last checked against each provider&apos;s official pricing page on <strong>{PRICING_CHECKED_ON}</strong>, and every row links to the page it came from.</li>
          <li>Prices are re-checked against those pages before each release. Each re-check, including what matched and what was not re-verified, is logged in <a className="underline underline-offset-4" href="https://github.com/Dharani-123-wq/trimline/blob/main/PRICING_SOURCES.md">PRICING_SOURCES.md</a>.</li>
          <li>Anything we could not confirm is excluded rather than guessed, and the exclusions are listed in the same file.</li>
          <li>If a price in a report looks out of date, check the linked page first. The date shown on every report is the last time we verified, not a promise that nothing has changed since.</li>
        </ul>
      </section>
    </article>
  );
}
