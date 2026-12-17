"use server";

import { callbackPreferenceFields, callbackPreferenceLabel, type Contact, type DeliveryResult, validateContact } from "@/lib/consultation";
import { intakeTransport, privacyNotice } from "@/lib/intake-config";
import { deliverCallback } from "@/lib/consultation-delivery";
import { guardedDelivery } from "@/lib/consultation-guard";

export async function requestCallback(contact: Contact, requestId: string): Promise<DeliveryResult> {
  const transport = intakeTransport();
  if (!transport || !privacyNotice().published || typeof contact?.fullName !== "string" || typeof contact.phone !== "string") return "failed";
  if (contact.fullName.length > 200 || contact.phone.length > 40 || /[\r\n]/.test(contact.fullName + contact.phone)) return "failed";
  if (typeof requestId !== "string" || !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(requestId)) return "failed";
  const data: Contact = { fullName: contact.fullName.trim(), phone: contact.phone.trim() };
  for (const field of callbackPreferenceFields) {
    const value = contact[field];
    if (value === undefined || value === "") continue;
    if (!callbackPreferenceLabel(field, value)) return "failed";
    data[field] = value;
  }
  const errors = validateContact(data);
  if (errors.fullName || errors.phone) return "failed";
  try {
    return await guardedDelivery(data, requestId.toLowerCase(), () => deliverCallback(transport, data, requestId));
  } catch {
    return "failed";
  }
}
