"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { requestCallback } from "@/app/consultation-action";
import { Button } from "@/components/Button";
import { en } from "@/i18n/en";
import { contactLimits, type Contact, type DeliveryResult, validateContact } from "@/lib/consultation";

// Server-rendered controls become interactive once the submit handler is available.
const subscribe = () => () => {};
const inputs = [
  { key: "fullName", label: en.form.name, type: "text", autoComplete: "name" },
  { key: "phone", label: en.form.phone, type: "tel", autoComplete: "tel" },
  { key: "email", label: en.form.email, type: "email", autoComplete: "email" },
] as const;

export function Consultation({ available, service = false, dedicated = false }: { available: boolean; service?: boolean; dedicated?: boolean }) {
  const [status, setStatus] = useState<"idle" | "sending" | DeliveryResult>("idle");
  const [errors, setErrors] = useState({ fullName: "", phone: "", email: "", questions: "" });
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const receipt = useRef<HTMLHeadingElement>(null);
  const pending = useRef(false);
  const requestId = useRef("");
  const copy = en.form;
  const locked = !available || !hydrated || status === "sending" || status === "uncertain";
  const ReceiptHeading = dedicated ? "h2" : "h3";
  useEffect(() => { if (status === "received") receipt.current?.focus(); }, [status]);

  function fieldChanged(key: keyof Contact) {
    requestId.current = "";
    if (errors[key]) setErrors(previous => ({ ...previous, [key]: "" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || pending.current) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (key: keyof Contact) => String(formData.get(key) ?? "").trim();
    const contact = {
      fullName: value("fullName"), phone: value("phone"), email: value("email"), questions: value("questions"),
    };
    const issues = validateContact(contact);
    setErrors(issues);
    const invalid = Object.entries(issues).find(([, message]) => message);
    if (invalid) {
      const control = form.elements.namedItem(invalid[0]);
      if (control instanceof HTMLElement) control.focus();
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
            {inputs.map(({ key, label, type, autoComplete }) => (
              <div className="field" key={key}>
                <label htmlFor={key}>{label}</label>
                <input id={key} name={key} type={type} autoComplete={autoComplete}
                  required={key !== "email"} maxLength={contactLimits[key]}
                  disabled={locked} aria-invalid={errors[key] ? true : undefined}
                  aria-describedby={errors[key] ? `${key}-error` : undefined}
                  onChange={() => fieldChanged(key)} />
                {errors[key] && <p id={`${key}-error`} className="field-error">{errors[key]}</p>}
              </div>
            ))}
            <div className="field field-questions">
              <label htmlFor="questions">{copy.questions}</label>
              <textarea id="questions" name="questions" rows={3} maxLength={contactLimits.questions} disabled={locked}
                aria-invalid={errors.questions ? true : undefined}
                aria-describedby={errors.questions ? "questions-note questions-error" : "questions-note"}
                onChange={() => fieldChanged("questions")} />
              {errors.questions && <p id="questions-error" className="field-error">{errors.questions}</p>}
              <p className="note" id="questions-note">{copy.questionsNote}</p>
            </div>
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
