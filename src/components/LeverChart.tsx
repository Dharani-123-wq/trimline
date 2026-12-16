import { usdWhole } from "@/lib/format";
import type { Report } from "@/lib/types";

interface Row {
  label: string;
  start: number;
  end: number;
  kind: "current" | "lever" | "result" | "commit";
  note: string;
}

export function LeverChart({ totals }: { totals: Report["totals"] }) {
  const { levers, currentMonthly, optimisedMonthly, committedMonthly } = totals;
  const rows: Row[] = [{ label: "Spend today", start: 0, end: currentMonthly, kind: "current", note: usdWhole(currentMonthly) }];
  let run = currentMonthly;
  const order: Array<[string, number]> = [
    ["Cheaper model", levers.downgrade],
    ["Routing", levers.routing],
    ["Prompt caching", levers.caching],
    ["Batch pricing", levers.batch],
  ];
  for (const [label, v] of order) {
    rows.push({ label, start: run - v, end: run, kind: "lever", note: v > 0.005 ? `-${usdWhole(v)}` : "$0" });
    run -= v;
  }
  rows.push({ label: "Optimised", start: 0, end: optimisedMonthly, kind: "result", note: usdWhole(optimisedMonthly) });
  rows.push({ label: "With Meterline commit", start: 0, end: committedMonthly, kind: "commit", note: usdWhole(committedMonthly) });

  const W = 720;
  const labelW = 170;
  const noteW = 90;
  const barW = W - labelW - noteW;
  const rowH = 44;
  const max = Math.max(currentMonthly, 1);
  const x = (v: number) => labelW + (v / max) * barW;
  const fill = { current: "var(--color-spend)", lever: "var(--color-save)", result: "var(--color-ink)", commit: "var(--color-commit)" } as const;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${rows.length * rowH + 8}`} role="img" aria-labelledby="chart-t" className="w-full">
        <title id="chart-t">Monthly spend waterfall from today&apos;s cost down to the optimised cost, by lever</title>
        {rows.map((r, i) => {
          const y = i * rowH + 6;
          const x0 = x(r.start);
          const w = Math.max(3, x(r.end) - x0);
          return (
            <g key={r.label}>
              <text x={0} y={y + 24} fontSize={15} fill="var(--color-ink)" fontWeight={r.kind === "lever" ? 400 : 700}>
                {r.label}
              </text>
              <rect x={x0} y={y + 6} width={w} height={26} rx={4} fill={fill[r.kind]} />
              <text x={W} y={y + 24} fontSize={15} textAnchor="end" fill="var(--color-ink)" fontWeight={700} className="num">
                {r.note}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-sm text-muted">
        Levers are applied in this order so nothing is counted twice: model first, then routing, caching, batch. Bars show monthly spend.
      </figcaption>
      <table className="sr-only">
        <caption>Monthly spend by lever</caption>
        <thead>
          <tr><th>Step</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}><td>{r.label}</td><td>{r.note}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
