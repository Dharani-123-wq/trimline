import type { Report, WorkloadLine } from "../types";

export interface StoredReport {
  id: string;
  inputs: { lines: WorkloadLine[] };
  result: Report;
  createdAt: string;
}

export interface LeadRecord {
  reportId: string | null;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  kind: "report" | "price_alert";
}

export interface Store {
  saveReport(r: StoredReport): Promise<void>;
  getReport(id: string): Promise<StoredReport | null>;
  saveLead(l: LeadRecord): Promise<void>;
  /** true = request allowed. Fixed window counter. */
  rateLimit(key: string, limit: number, windowSec: number): Promise<boolean>;
  /** true = budget reserved. false = the daily cap would be exceeded. */
  reserveSpend(day: string, amountUsd: number, capUsd: number): Promise<boolean>;
}

/** Dev-only. State lives in the server process and is lost on restart, and is not shared across serverless instances. */
class MemoryStore implements Store {
  private reports = new Map<string, StoredReport>();
  private leads: LeadRecord[] = [];
  private counters = new Map<string, number>();
  private spend = new Map<string, number>();

  async saveReport(r: StoredReport) {
    this.reports.set(r.id, r);
  }
  async getReport(id: string) {
    return this.reports.get(id) ?? null;
  }
  async saveLead(l: LeadRecord) {
    this.leads.push(l);
  }
  async rateLimit(key: string, limit: number, windowSec: number) {
    const w = Math.floor(Date.now() / 1000 / windowSec);
    const k = `${key}:${w}`;
    const n = (this.counters.get(k) ?? 0) + 1;
    this.counters.set(k, n);
    return n <= limit;
  }
  async reserveSpend(day: string, amountUsd: number, capUsd: number) {
    const cur = this.spend.get(day) ?? 0;
    if (cur + amountUsd > capUsd) return false;
    this.spend.set(day, cur + amountUsd);
    return true;
  }
}

class SupabaseStore implements Store {
  constructor(
    private url: string,
    private key: string,
  ) {}

    private headers(extra?: Record<string, string>): Record<string, string> {
    const h: Record<string, string> = { apikey: this.key, "content-type": "application/json", ...extra };
    // Legacy service_role keys are JWTs and need a Bearer header; new sb_secret_ keys must not send one.
    if (this.key.startsWith("eyJ")) h.authorization = `Bearer ${this.key}`;
    return h;
  }
  private async rest(path: string, init: RequestInit) {
    const res = await fetch(`${this.url}/rest/v1/${path}`, { ...init, cache: "no-store" });
    if (!res.ok) throw new Error(`Supabase ${path} failed: ${res.status}`);
    return res;
  }

  async saveReport(r: StoredReport) {
    await this.rest("reports", {
      method: "POST",
      headers: this.headers({ prefer: "return=minimal" }),
      body: JSON.stringify({ id: r.id, inputs: r.inputs, result: r.result, created_at: r.createdAt }),
    });
  }

  async getReport(id: string) {
    const res = await this.rest(`reports?id=eq.${encodeURIComponent(id)}&select=id,inputs,result,created_at&limit=1`, {
      headers: this.headers(),
    });
    const rows = (await res.json()) as Array<{ id: string; inputs: StoredReport["inputs"]; result: Report; created_at: string }>;
    const row = rows[0];
    return row ? { id: row.id, inputs: row.inputs, result: row.result, createdAt: row.created_at } : null;
  }

  async saveLead(l: LeadRecord) {
    await this.rest("leads", {
      method: "POST",
      headers: this.headers({ prefer: "return=minimal" }),
      body: JSON.stringify({
        report_id: l.reportId,
        email: l.email,
        company: l.company ?? null,
        role: l.role ?? null,
        spend_band: l.spendBand ?? null,
        kind: l.kind,
      }),
    });
  }

  async rateLimit(key: string, limit: number, windowSec: number) {
    const res = await this.rest("rpc/rate_limit_hit", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ p_key: key, p_window: windowSec, p_limit: limit }),
    });
    return (await res.json()) === true;
  }

  async reserveSpend(day: string, amountUsd: number, capUsd: number) {
    const res = await this.rest("rpc/spend_reserve", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ p_day: day, p_amount: amountUsd, p_cap: capUsd }),
    });
    return (await res.json()) === true;
  }
}

const g = globalThis as unknown as { __trimlineMemory?: MemoryStore };

export function getStore(): Store {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return new SupabaseStore(url.replace(/\/$/, ""), key);
  g.__trimlineMemory ??= new MemoryStore();
  return g.__trimlineMemory;
}

export function usingMemoryStore(): boolean {
  return !(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
