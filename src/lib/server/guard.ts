import { createHash, randomInt } from "node:crypto";
import type { Store } from "./store";

const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alike characters

export function newReportId(length = 10): string {
  let id = "";
  for (let i = 0; i < length; i++) id += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return id;
}

export function isReportId(id: string): boolean {
  return /^[a-km-np-z2-9]{10}$/.test(id);
}

/** First hop of x-forwarded-for, hashed with a salt so raw IPs never reach the database. */
export function clientKey(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? "dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

export const LIMITS = {
  intakePerHour: 6,
  reportPerHour: 30,
  leadPerHour: 5,
} as const;

export type LimitResult = "ok" | "limited" | "unavailable";

/** Distinguishes "you are over the limit" from "the limiter itself is down" so users get an honest message. */
export async function checkLimit(store: Store, bucket: string, ipKey: string, limit: number): Promise<LimitResult> {
  try {
    return (await store.rateLimit(`${bucket}:${ipKey}`, limit, 3600)) ? "ok" : "limited";
  } catch {
    // If the limiter itself is down, fail closed for anything that costs money or sends mail.
    return "unavailable";
  }
}

export async function allow(store: Store, bucket: string, ipKey: string, limit: number): Promise<boolean> {
  return (await checkLimit(store, bucket, ipKey, limit)) === "ok";
}

export const UNAVAILABLE_MESSAGE = "The service is temporarily unavailable. Please try again in a few minutes.";

/** Reject oversized JSON bodies before parsing them. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown | null> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
