import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import type { Contact, DeliveryResult } from "@/lib/consultation";
import { httpsUrl } from "@/lib/intake-config";

const receiptSeconds = 24 * 60 * 60;
const processSalt = randomBytes(32);
const entries = new Map<string, { value: string; expires: number }>();

// SET NX GET returns the existing receipt or reserves this ID for one sender.
// The shared store holds only opaque keys, counters and delivery state.
async function redis(command: (string | number)[]) {
  const url = httpsUrl(process.env.UPSTASH_REDIS_REST_URL);
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Callback store configuration is incomplete");
  const response = await fetch(url, {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(3000),
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!response.ok) throw new Error("Callback store unavailable");
  const body = await response.json();
  if (!body || body.error || !("result" in body)) throw new Error("Callback store unavailable");
  return body.result as string | number | null;
}

function shared() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function countAttempt(key: string, seconds: number) {
  if (shared()) {
    const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
    return Number(await redis(["EVAL", script, 1, key, seconds]));
  }
  const entry = entries.get(key);
  const count = Number(entry?.value ?? 0) + 1;
  entries.set(key, { value: String(count), expires: entry?.expires ?? Date.now() + seconds * 1000 });
  return count;
}

export async function guardedDelivery(contact: Contact, id: string, send: () => Promise<DeliveryResult>): Promise<DeliveryResult> {
  const salt = process.env.UPSTASH_REDIS_REST_TOKEN || processSalt;
  const digest = (value: string) => createHmac("sha256", salt).update(value).digest("hex");
  const phone = contact.phone.replace(/\D/g, "");
  const preferences = contact.callbackDay || contact.callbackTime
    ? [contact.callbackDay, contact.callbackTime] : [];
  const fingerprint = digest(JSON.stringify([contact.fullName, phone, ...preferences]));
  const prefix = "sonoran:callback:";
  const key = prefix + "request:" + id;
  const pending = "pending:" + fingerprint;
  const confirmed = "received:" + fingerprint;
  let previous;
  if (shared()) {
    previous = await redis(["SET", key, pending, "EX", receiptSeconds, "NX", "GET"]);
  } else {
    const now = Date.now();
    for (const [k, entry] of entries) if (entry.expires <= now) entries.delete(k);
    previous = entries.get(key)?.value;
    if (!previous) entries.set(key, { value: pending, expires: now + receiptSeconds * 1000 });
  }
  if (previous) return previous === confirmed ? "received" : previous === pending ? "uncertain" : "failed";

  let result: DeliveryResult = "failed";
  try {
    const allowed = await countAttempt(prefix + "total", 60) <= 30 &&
      await countAttempt(prefix + "phone:" + digest(phone), 900) <= 3;
    result = allowed ? await send() : "limited";
    return result;
  } finally {
    // An ambiguous send keeps its reservation. A definitive rejection releases it for an explicit retry.
    if (result === "received") {
      // Acceptance is authoritative even if updating the pending reservation fails.
      if (shared()) {
        try { await redis(["SET", key, confirmed, "EX", receiptSeconds]); }
        catch { /* The original pending reservation still suppresses a replay. */ }
      }
      else entries.set(key, { value: confirmed, expires: Date.now() + receiptSeconds * 1000 });
    } else if (result !== "uncertain") {
      if (shared()) await redis(["DEL", key]);
      else entries.delete(key);
    }
  }
}
