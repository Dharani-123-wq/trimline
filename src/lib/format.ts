export function usd(n: number): string {
  const v = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (v >= 100) return `${sign}$${Math.round(v).toLocaleString("en-US")}`;
  if (v >= 1) return `${sign}$${v.toFixed(2)}`;
  return `${sign}$${v.toFixed(v === 0 ? 0 : 3)}`;
}

export function usdWhole(n: number): string {
  return `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export function compact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
