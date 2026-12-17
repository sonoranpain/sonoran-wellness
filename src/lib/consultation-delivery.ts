import "server-only";
import { callbackPreferenceLabel, type Contact, type DeliveryResult } from "@/lib/consultation";
import type { intakeTransport } from "@/lib/intake-config";
import { en } from "@/i18n/en";

type Transport = NonNullable<ReturnType<typeof intakeTransport>>;

export async function deliverCallback(transport: Transport, contact: Contact, requestId: string): Promise<DeliveryResult> {
  const options = { method: "POST", cache: "no-store", redirect: "error" } as const;
  try {
    if (transport.kind === "webhook") {
      const response = await fetch(transport.endpoint, {
        ...options,
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestId },
        body: JSON.stringify(contact),
        signal: AbortSignal.timeout(10000),
      });
      return response.ok ? "received" : "failed";
    }
    const day = callbackPreferenceLabel("callbackDay", contact.callbackDay);
    const time = callbackPreferenceLabel("callbackTime", contact.callbackTime);
    const content = [
      `Full name: ${contact.fullName}`,
      `Phone number: ${contact.phone}`,
      ...(day ? [`Preferred callback day: ${day}`] : []),
      ...(time ? [`Preferred callback time: ${time} (Phoenix local time)`] : []),
      `Request reference: ${requestId}`,
    ].join("\n");
    const response = await fetch("https://api.smtp.com/v4/messages", {
      ...options,
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-SMTPCOM-API": transport.key },
      body: JSON.stringify({
        channel: transport.channel,
        recipients: { to: [{ address: transport.to }] },
        originator: { from: { name: en.siteName, address: transport.from } },
        subject: "Consultation callback request",
        body: { parts: [{ type: "text/plain", charset: "UTF-8", content }] },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return response.status >= 500 || response.status === 408 ? "uncertain" : "failed";
    const result = await response.json();
    if (result?.status === "fail" || result?.status === "error") return "failed";
    const data = result?.data;
    const accepted = (typeof data?.msg_id === "string" && data.msg_id.trim()) ||
      (typeof data?.message === "string" && /^accepted,\s*msg_id:\s*[a-z\d][a-z\d._-]*\s*$/i.test(data.message));
    return result?.status === "success" && accepted ? "received" : "uncertain";
  } catch {
    // The HTTPS receiver deduplicates retries. A lost SMTP response can follow a successful send.
    return transport.kind === "webhook" ? "failed" : "uncertain";
  }
}
