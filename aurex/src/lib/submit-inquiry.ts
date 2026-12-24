"use server";

import { headers } from "next/headers";
import { formatInquiry, parseInquiry, type InquiryState } from "./inquiry";

// Best effort, per server instance. Put a platform-level limit in front of the
// site if it ever attracts determined spam.
const WINDOW = 10 * 60_000;
const MAX = 5;
const hits = new Map<string, number[]>();

function limited(key: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX;
}

export async function submitInquiry(_: InquiryState, form: FormData): Promise<InquiryState> {
  const { values, errors } = parseInquiry((k) => form.get(k));
  if (Object.keys(errors).length) return { status: "invalid", errors, values };

  const endpoint = process.env.INQUIRY_WEBHOOK_URL?.trim();
  if (!endpoint) return { status: "offline", errors: {}, values };

  // Honeypot: people never see this field. Report a failure, not a false success.
  if (form.get("website")) return { status: "failed", errors: {}, values };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited(ip)) return { status: "limited", errors: {}, values };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, text: formatInquiry(values), source: "website" }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Webhook answered ${res.status}`);
    return { status: "sent", errors: {}, values };
  } catch (e) {
    console.error("Inquiry delivery failed:", e instanceof Error ? e.message : "unknown error");
    return { status: "failed", errors: {}, values };
  }
}
