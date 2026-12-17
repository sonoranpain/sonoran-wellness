import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import process from "node:process";
import { afterEach, beforeEach, test } from "node:test";
import { URL } from "node:url";

// Next normally resolves the project alias and the server-only marker during compilation.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export{}" };
    const path = specifier.startsWith("@/") ? new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href : specifier;
    const resolved = next(path, context);
    return resolved.url.endsWith(".ts") ? { ...resolved, format: "module-typescript" } : resolved;
  },
});
const { requestCallback } = await import("../src/app/consultation-action.ts");
const { intakeAvailable, privacyNotice } = await import("../src/lib/intake-config.ts");
const { validateContact } = await import("../src/lib/consultation.ts");

const originalFetch = globalThis.fetch;
let deliveries;
let sequence = 0;
const contact = () => ({ fullName: "Test Person", phone: "(602) 555-" + String(100 + sequence++).padStart(4, "0") });
const json = body => globalThis.Response.json(body);

beforeEach(() => {
  for (const key of Object.keys(process.env)) if (/^(?:CONSULTATION_|SMTP_|UPSTASH_REDIS_)/.test(key)) delete process.env[key];
  Object.assign(process.env, {
    SMTP_API: "synthetic-key", SMTP_CHANNEL: "test", CONSULTATION_TRANSPORT: "smtpcom",
    CONSULTATION_FROM_EMAIL: "sender@example.invalid", CONSULTATION_TO_EMAIL: "intake@example.invalid",
    CONSULTATION_PRIVACY_URL: "https://notice.example.invalid/approved",
  });
  deliveries = [];
  globalThis.fetch = async (url, options) => {
    deliveries.push({ url, options });
    return json({ status: "success", data: { message: "accepted, msg_id: test-4" } });
  };
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("requires a published notice and a configured transport", async () => {
  delete process.env.CONSULTATION_PRIVACY_URL;
  assert.equal(intakeAvailable(), false);
  assert.equal(await requestCallback(contact(), randomUUID()), "failed");
  process.env.CONSULTATION_PRIVACY_NOTICE = "Synthetic notice.";
  process.env.CONSULTATION_PRIVACY_CONTACT = "Privacy office";
  process.env.CONSULTATION_PRIVACY_EFFECTIVE_DATE = "2026-02-30";
  assert.equal(privacyNotice().published, false);
  process.env.CONSULTATION_PRIVACY_EFFECTIVE_DATE = "2026-02-20";
  assert.equal(intakeAvailable(), true);
  delete process.env.SMTP_CHANNEL;
  assert.equal(intakeAvailable(), false);
  assert.equal(deliveries.length, 0);
});

test("validates contact fields and rejects invalid requests before delivery", async () => {
  const valid = contact();
  assert.ok(validateContact({ fullName: "", phone: "" }).fullName);
  assert.ok(validateContact({ ...valid, phone: "123" }).phone);
  assert.equal(await requestCallback({ ...valid, fullName: " " }, randomUUID()), "failed");
  assert.equal(await requestCallback({ ...valid, phone: "abc" }, randomUUID()), "failed");
  assert.equal(await requestCallback({ ...valid, email: "missing-at.example.invalid" }, randomUUID()), "failed");
  assert.equal(await requestCallback({ ...valid, questions: "x".repeat(1001) }, randomUUID()), "failed");
  assert.equal(await requestCallback(valid, "invalid"), "failed");
  assert.equal(deliveries.length, 0);
});

test("sends email and questions in one staff notification and reuses the accepted receipt", async () => {
  const person = { ...contact(), email: "test@example.invalid", questions: "What is the fee?\nWhat should I bring?" }, id = randomUUID();
  assert.equal(await requestCallback(person, id), "received");
  assert.equal(await requestCallback(person, id), "received");
  assert.equal(await requestCallback({ ...person, fullName: "Different" }, id), "failed");
  assert.equal(await requestCallback({ ...person, questions: "May I ask about availability?" }, id), "failed");
  assert.equal(deliveries.length, 1);
  const { url, options } = deliveries[0], payload = JSON.parse(options.body);
  assert.equal(url, "https://api.smtp.com/v4/messages");
  assert.equal(options.headers["X-SMTPCOM-API"], "synthetic-key");
  assert.deepEqual(payload.recipients.to, [{ address: "intake@example.invalid" }]);
  assert.equal(payload.originator.from.address, "sender@example.invalid");
  assert.ok(payload.body.parts[0].content.includes(person.phone));
  assert.ok(payload.body.parts[0].content.includes(person.email));
  assert.ok(payload.body.parts[0].content.includes(person.questions));
  assert.ok(payload.body.parts[0].content.includes(id));
  assert.ok(!payload.subject.includes(person.fullName));
});

test("reserves an in-flight request before a concurrent submission", async () => {
  let accept, notify;
  const started = new Promise(resolve => { notify = resolve; });
  const response = new Promise(resolve => { accept = resolve; });
  globalThis.fetch = () => { deliveries.push(1); notify(); return response; };
  const person = contact(), id = randomUUID();
  const first = requestCallback(person, id);
  await started;
  assert.equal(await requestCallback(person, id), "uncertain");
  accept(json({ status: "success", data: { msg_id: "test-id" } }));
  assert.equal(await first, "received");
  assert.equal(deliveries.length, 1);
});

test("retries a confirmed rejection and requires a provider message ID", async () => {
  const person = contact(), id = randomUUID();
  globalThis.fetch = async () => json({ status: "fail" });
  assert.equal(await requestCallback(person, id), "failed");
  globalThis.fetch = async () => json({ status: "success", data: { msg_id: "test-id" } });
  assert.equal(await requestCallback(person, id), "received");
  globalThis.fetch = async () => json({ status: "success", data: {} });
  assert.equal(await requestCallback(contact(), randomUUID()), "uncertain");
});

test("retains an uncertain SMTP reservation after a timeout", async () => {
  globalThis.fetch = async () => { deliveries.push(1); throw new Error("Synthetic timeout"); };
  const person = contact(), id = randomUUID();
  assert.equal(await requestCallback(person, id), "uncertain");
  assert.equal(await requestCallback(person, id), "uncertain");
  assert.equal(deliveries.length, 1);
});

test("limits repeated attempts for the same normalized phone number", async () => {
  const person = contact();
  for (let i = 0; i < 3; i++) assert.equal(await requestCallback(person, randomUUID()), "received");
  assert.equal(await requestCallback({ ...person, phone: person.phone.replace(/\D/g, "") }, randomUUID()), "limited");
  assert.equal(deliveries.length, 3);
});

test("keeps the existing HTTPS receiver contract and retries with one key", async () => {
  delete process.env.CONSULTATION_TRANSPORT;
  process.env.CONSULTATION_INTAKE_URL = "https://receiver.example.invalid/callback";
  globalThis.fetch = async (url, options) => {
    deliveries.push({ url, options });
    return new globalThis.Response(null, { status: deliveries.length === 1 ? 503 : 204 });
  };
  const person = contact(), id = randomUUID();
  assert.equal(await requestCallback(person, id), "failed");
  assert.equal(await requestCallback(person, id), "received");
  for (const { url, options } of deliveries) {
    assert.equal(url, process.env.CONSULTATION_INTAKE_URL);
    assert.equal(options.headers["Idempotency-Key"], id);
    assert.deepEqual(JSON.parse(options.body), person);
  }
  const withDetails = { ...person, email: "test@example.invalid", questions: "What should I bring?" };
  assert.equal(await requestCallback(withDetails, randomUUID()), "received");
  assert.deepEqual(JSON.parse(deliveries[2].options.body), withDetails);
});

test("shares reservations by request ID and keeps contact details out of shared state", async () => {
  process.env.UPSTASH_REDIS_REST_URL = "https://store.example.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "synthetic-store-token";
  const values = new Map(), commands = [];
  globalThis.fetch = async (url, options) => {
    if (new URL(url).hostname !== "store.example.invalid") {
      deliveries.push(1);
      return json({ status: "success", data: { msg_id: "test" } });
    }
    const args = JSON.parse(options.body);
    commands.push(args);
    if (args[0] === "EVAL") {
      const n = (values.get(args[3]) ?? 0) + 1;
      values.set(args[3], n);
      return json({ result: n });
    }
    assert.equal(args[0], "SET");
    const previous = values.get(args[1]) ?? null;
    if (!args.includes("NX") || !previous) values.set(args[1], args[2]);
    return json({ result: args.includes("GET") ? previous : "OK" });
  };
  const person = contact(), id = randomUUID();
  assert.equal(await requestCallback(person, id), "received");
  assert.equal(await requestCallback(person, id), "received");
  assert.equal(deliveries.length, 1);
  const stored = JSON.stringify(commands);
  assert.ok(!stored.includes(person.fullName) && !stored.includes(person.phone.replace(/\D/g, "")));
});

test("holds delivery when the configured shared store is unavailable", async () => {
  process.env.UPSTASH_REDIS_REST_URL = "https://store.example.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "synthetic-store-token";
  globalThis.fetch = async url => { deliveries.push(new URL(url).hostname); return new globalThis.Response(null, { status: 503 }); };
  assert.equal(await requestCallback(contact(), randomUUID()), "failed");
  assert.deepEqual(deliveries, ["store.example.invalid"]);
});
