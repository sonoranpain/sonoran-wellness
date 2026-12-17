import "server-only";

export function httpsUrl(value?: string) {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
}

export function privacyNotice() {
  const text = process.env.CONSULTATION_PRIVACY_NOTICE?.trim();
  const contact = process.env.CONSULTATION_PRIVACY_CONTACT?.trim();
  const date = process.env.CONSULTATION_PRIVACY_EFFECTIVE_DATE?.trim();
  const isoDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + "T00:00:00Z") : undefined;
  const effective = date && isoDate && Number.isFinite(isoDate.getTime()) && isoDate.toISOString().startsWith(date)
    ? isoDate.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }) : undefined;
  const source = httpsUrl(process.env.CONSULTATION_PRIVACY_URL);
  const site = httpsUrl(process.env.SITE_URL);
  const noticeUrl = source ? new URL(source) : undefined;
  const selfLink = noticeUrl && site && noticeUrl.origin === new URL(site).origin && /^\/privacy\/?$/.test(noticeUrl.pathname);
  const external = selfLink ? undefined : source;
  const paragraphs = text && contact && effective ? text.split(/\r?\n\s*\r?\n/).filter(Boolean) : [];
  return { paragraphs, effective, contact, external, published: Boolean(external || paragraphs.length) };
}

type Transport =
  | { kind: "webhook"; endpoint: string }
  | { kind: "smtpcom"; key: string; channel: string; from: string; to: string };

export function intakeTransport(): Transport | undefined {
  const endpoint = httpsUrl(process.env.CONSULTATION_INTAKE_URL);
  const mode = process.env.CONSULTATION_TRANSPORT?.trim() || (endpoint ? "webhook" : "smtpcom");
  if (mode === "webhook") return endpoint ? { kind: "webhook", endpoint } : undefined;
  const key = process.env.SMTP_API?.trim();
  const channel = process.env.SMTP_CHANNEL?.trim();
  const from = process.env.CONSULTATION_FROM_EMAIL?.trim();
  const to = process.env.CONSULTATION_TO_EMAIL?.trim();
  const mailbox = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
  if (mode === "smtpcom" && key && channel && from && to && mailbox.test(from) && mailbox.test(to)) {
    return { kind: "smtpcom", key, channel, from, to };
  }
}

export function intakeAvailable() {
  return privacyNotice().published && Boolean(intakeTransport());
}
