"use client";

import { useState } from "react";
import { SPEND_BANDS, SPEND_BAND_LABELS } from "@/lib/schema";

type Kind = "report" | "price_alert";

export function LeadForm(props: { reportId: string; kind: Kind; showCall: boolean; bookingUrl: string }) {
  const { reportId, kind } = props;
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [emailed, setEmailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: fd.get("email"),
          company: fd.get("company") || undefined,
          role: fd.get("role") || undefined,
          spendBand: fd.get("spendBand") || undefined,
          website: fd.get("website") || undefined,
          reportId,
          kind,
        }),
      });
      const data = (await res.json()) as { ok: boolean; emailed?: boolean; message?: string };
      if (!data.ok) {
        setError(data.message ?? "Something went wrong.");
        setState("idle");
        return;
      }
      setEmailed(Boolean(data.emailed));
      setState("done");
    } catch {
      setError("Network error. Please try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="space-y-3">
        <p className="font-semibold">{kind === "report" ? (emailed ? "Sent. Check your inbox for the link." : "Saved. (Email delivery isn't available right now; this page's link is your report.)") : "You're on the list. We'll email you when prices move for your stack."}</p>
        {props.showCall && kind === "report" && (
          <a className="btn btn-primary" href={props.bookingUrl}>
            Book a 20-minute call with Meterline
          </a>
        )}
      </div>
    );
  }

  const id = `lead-${kind}`;
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-email`} className="block text-sm font-semibold">Email</label>
          <input id={`${id}-email`} name="email" type="email" required autoComplete="email" maxLength={254} className="field mt-1" />
        </div>
        {kind === "report" && (
          <>
            <div>
              <label htmlFor={`${id}-company`} className="block text-sm font-semibold">Company (optional)</label>
              <input id={`${id}-company`} name="company" autoComplete="organization" maxLength={80} className="field mt-1" />
            </div>
            <div>
              <label htmlFor={`${id}-role`} className="block text-sm font-semibold">Role (optional)</label>
              <input id={`${id}-role`} name="role" maxLength={60} className="field mt-1" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-spend`} className="block text-sm font-semibold">Monthly LLM spend (optional)</label>
              <select id={`${id}-spend`} name="spendBand" defaultValue="" className="field mt-1">
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((b) => (
                  <option key={b} value={b}>{SPEND_BAND_LABELS[b]}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>
      <div className="sr-only" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div aria-live="polite">{error && <p className="rounded-lg bg-spend-soft px-3 py-2 text-sm">{error}</p>}</div>
      <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : kind === "report" ? "Email me this report" : "Tell me when prices drop"}
      </button>
      <p className="text-xs text-muted">One email with your link. No newsletter unless you ask. Your email never appears on the shareable page.</p>
    </form>
  );
}
