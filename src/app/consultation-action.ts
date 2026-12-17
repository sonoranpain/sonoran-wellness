"use server";

import { contactLimits, type Contact, type DeliveryResult, validateContact } from "@/lib/consultation";
import { intakeTransport, privacyNotice } from "@/lib/intake-config";
import { deliverCallback } from "@/lib/consultation-delivery";
import { guardedDelivery } from "@/lib/consultation-guard";

export async function requestCallback(contact: Contact, requestId: string): Promise<DeliveryResult> {
  const transport = intakeTransport();
  if (!transport || !privacyNotice().published || typeof contact?.fullName !== "string" || typeof contact.phone !== "string") return "failed";
  if (contact.fullName.length > contactLimits.fullName || contact.phone.length > contactLimits.phone || /[\r\n]/.test(contact.fullName + contact.phone)) return "failed";
  if (typeof requestId !== "string" || !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(requestId)) return "failed";
  const data: Contact = { fullName: contact.fullName.trim(), phone: contact.phone.trim() };
  for (const field of ["email", "questions"] as const) {
    const value = contact[field];
    if (value === undefined) continue;
    if (typeof value !== "string") return "failed";
    const trimmed = value.trim();
    if (trimmed) data[field] = trimmed;
  }
  const errors = validateContact(data);
  if (Object.values(errors).some(Boolean)) return "failed";
  try {
    return await guardedDelivery(data, requestId.toLowerCase(), () => deliverCallback(transport, data, requestId));
  } catch {
    return "failed";
  }
}
