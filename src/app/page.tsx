import { Calculator } from "@/components/Calculator";

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Only what you submit: the workload numbers behind your report, which power its share link. Your email and company are stored separately and never appear on the public page. The plain-English box is sent to an AI model to draft the form and is not saved. Don't paste secrets or customer data into it.",
  },
  {
    q: "How accurate is this?",
    a: "Prices are copied from each provider's official pricing page and dated. Quality tiers are judgment calls backed by published benchmarks and listed on the methodology page. Treat the result as a shortlist to test on your own prompts, not a promise.",
  },
  {
    q: "What's in it for Meterline?",
    a: "Meterline sells committed capacity, so we only win when your bill is large and sensible. If you're already efficient, we say so and don't invent savings.",
  },
  {
    q: "Do I need to know my token counts?",
    a: "No. Describe the workload in plain English and we'll draft the numbers, mark which ones are guesses, and let you edit them before anything is calculated.",
  },
  {
    q: "Does it work without the AI?",
    a: "Yes. The AI only drafts the form. Every cost and recommendation comes from deterministic code, and the manual form is always there.",
  },
];

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-5 pb-10 pt-6 sm:pt-12">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-save">Free LLM cost audit</p>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Cut your LLM bill <span className="italic">without</span> cutting quality.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Describe your workload. Get cheaper models that meet your quality bar, plus the caching and batch savings you&apos;re missing. Free, no login.
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <li>6 providers, 30+ models</li>
          <li>Official prices, dated</li>
          <li>Honest when there&apos;s nothing to save</li>
        </ul>
      </section>

      <div className="mx-auto max-w-5xl px-5">
        <Calculator />

        <section aria-labelledby="faq-h" className="mt-20">
          <h2 id="faq-h" className="font-display text-3xl font-bold">
            Questions
          </h2>
          <dl className="mt-6 divide-y divide-rule border-y border-rule">
            {FAQ.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 max-w-3xl text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
