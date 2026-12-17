"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { requestCallback } from "@/app/consultation-action";
import { Button } from "@/components/Button";
import { en } from "@/i18n/en";
import { callbackPreferenceFields, type DeliveryResult, validateContact } from "@/lib/consultation";

// Server-rendered controls become interactive once the submit handler is available.
const subscribe = () => () => {};

export function Consultation({ available, service = false, dedicated = false }: { available: boolean; service?: boolean; dedicated?: boolean }) {
  const [status, setStatus] = useState<"idle" | "sending" | DeliveryResult>("idle");
  const [errors, setErrors] = useState({ fullName: "", phone: "" });
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const receipt = useRef<HTMLHeadingElement>(null);
  const pending = useRef(false);
  const requestId = useRef("");
  const copy = en.form;
  const locked = !available || !hydrated || status === "sending" || status === "uncertain";
  const ReceiptHeading = dedicated ? "h2" : "h3";
  useEffect(() => { if (status === "received") receipt.current?.focus(); }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || pending.current) return;
    const form = event.currentTarget;
    const name = form.elements.namedItem("fullName") as HTMLInputElement;
    const phone = form.elements.namedItem("phone") as HTMLInputElement;
    const formData = new FormData(form);
    const contact = {
      fullName: name.value.trim(),
      phone: phone.value.trim(),
      callbackDay: String(formData.get("callbackDay") ?? ""),
      callbackTime: String(formData.get("callbackTime") ?? ""),
    };
    const issues = validateContact(contact);
    setErrors(issues);
    if (issues.fullName || issues.phone) {
      (issues.fullName ? name : phone).focus();
      return;
    }
    pending.current = true;
    setStatus("sending");
    try {
      requestId.current ||= crypto.randomUUID();
      setStatus(await requestCallback(contact, requestId.current));
    } catch {
      setStatus("failed");
    } finally {
      pending.current = false;
    }
  }

  return (
    <section className={dedicated ? "callback-form" : "consultation"} id="consultation" aria-labelledby="consultation-title" tabIndex={-1}>
      {!dedicated && <p className="location" data-lines={service ? undefined : true}>{copy.location}</p>}
      <div className="request" data-arrive={!dedicated && !service ? true : undefined}>
        {!dedicated && <h2 id="consultation-title">{en.consult}</h2>}
        {status === "received" ? (
          <div className="receipt">
            <svg className="tick" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
              <circle cx="24" cy="24" r="22.5" pathLength="1" /><path d="M15 24.8l6.2 6.2L33.5 18" pathLength="1" />
            </svg>
            <ReceiptHeading id="receipt-title" ref={receipt} tabIndex={-1}>{copy.receipt}</ReceiptHeading><p>{copy.thanks}</p>
          </div>
        ) : (
          <form method="post" aria-labelledby="consultation-title" noValidate onSubmit={submit}>
            {!dedicated && <p>{copy.intro}</p>}
            {available && <noscript><p className="note">{copy.requiresScript}</p></noscript>}
            <p className="note">{available ? copy.required : copy.closed}</p>
            {(["fullName", "phone"] as const).map(key => (
              <div className="field" key={key}>
                <label htmlFor={key}>{key === "fullName" ? copy.name : copy.phone}</label>
                <input id={key} name={key} type={key === "phone" ? "tel" : "text"}
                  autoComplete={key === "phone" ? "tel" : "name"} required maxLength={key === "phone" ? 40 : 200}
                  disabled={locked} aria-invalid={errors[key] ? true : undefined}
                  aria-describedby={errors[key] ? `${key}-error` : undefined}
                  onChange={() => { requestId.current = ""; if (errors[key]) setErrors(previous => ({ ...previous, [key]: "" })); }} />
                {errors[key] && <p id={`${key}-error`} className="field-error">{errors[key]}</p>}
              </div>
            ))}
            {callbackPreferenceFields.map(key => (
              <div className="field" key={key}>
                <label htmlFor={key}>{copy.callbackPreferences[key].label}</label>
                <select id={key} name={key} disabled={locked}
                  aria-describedby={key === "callbackTime" ? "callback-time-zone" : undefined}
                  onChange={() => { requestId.current = ""; }}>
                  <option value="">{copy.noPreference}</option>
                  {copy.callbackPreferences[key].options.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                {key === "callbackTime" && <p className="note" id="callback-time-zone">{copy.callbackTimeZone}</p>}
              </div>
            ))}
            {status === "failed" && <p role="alert" className="failure">{copy.failure}</p>}
            {status === "uncertain" && <p role="alert" className="failure">{copy.uncertain}</p>}
            {status === "limited" && <p role="alert" className="failure">{copy.limited}</p>}
            <Button type="submit" disabled={locked}>
              {status === "sending" ? copy.sending : status === "failed" ? copy.retry : en.consult}
            </Button>
            <p className="note">{copy.purpose} <a href="/privacy" target="_blank" rel="noopener noreferrer" title={en.newTab}>{copy.privacy}</a></p>
          </form>
        )}
        <p className="sr-only" role="status">{status === "sending" ? copy.sending : status === "received" ? copy.receipt : ""}</p>
      </div>
    </section>
  );
}
