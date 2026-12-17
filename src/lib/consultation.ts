import { en } from "@/i18n/en";

export type Contact = { fullName: string; phone: string; callbackDay?: string; callbackTime?: string };
export type DeliveryResult = "received" | "failed" | "uncertain" | "limited";

export const callbackPreferenceFields = ["callbackDay", "callbackTime"] as const;

export function callbackPreferenceLabel(field: typeof callbackPreferenceFields[number], value?: string) {
  return en.form.callbackPreferences[field].options.find(option => option.value === value)?.label;
}

export function validateContact({ fullName, phone }: Contact) {
  const digits = phone.replace(/\D/g, "").length;
  const validPhone = /^\+?[\d\s().-]+$/.test(phone) && digits >= (phone.startsWith("+") ? 7 : 10) && digits <= 15;
  return {
    fullName: fullName.trim() ? "" : en.form.missingName,
    phone: !phone.trim() ? en.form.missingPhone : validPhone ? "" : en.form.invalidPhone,
  };
}
