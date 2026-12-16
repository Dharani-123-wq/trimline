export interface SendResult {
  sent: boolean;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

export async function sendReportEmail(to: string, reportId: string, headline: string): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false };
  const link = `${siteUrl()}/r/${reportId}`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Trimline <onboarding@resend.dev>",
      to: [to],
      subject: "Your LLM cost report from Trimline",
      html: `<p>${escapeHtml(headline)}.</p><p><a href="${link}">Open your report</a></p><p style="color:#666;font-size:12px">Trimline is a free tool by Meterline (a fictional company created for an assignment). Prices were checked against official provider pages; verify before committing spend.</p>`,
      text: `${headline}.\n\nOpen your report: ${link}\n`,
    }),
  });
  return { sent: res.ok };
}

export async function sendAlertConfirmation(to: string): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Trimline <onboarding@resend.dev>",
      to: [to],
      subject: "You're on the Trimline price-drop list",
      text: "We'll email you when a provider price change moves the numbers for your stack. Reply to this email to be removed.",
    }),
  });
  return { sent: res.ok };
}
