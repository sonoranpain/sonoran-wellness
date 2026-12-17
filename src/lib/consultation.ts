import { en } from "@/i18n/en";

export type Contact = { fullName: string; phone: string; email?: string; questions?: string };
export type DeliveryResult = "received" | "failed" | "uncertain" | "limited";

export const contactLimits = { fullName: 200, phone: 40, email: 254, questions: 1000 } as const;

export function validateContact({ fullName, phone, email, questions }: Contact) {
  const digits = phone.replace(/\D/g, "").length;
  const validPhone = /^\+?[\d\s().-]+$/.test(phone) && digits >= (phone.startsWith("+") ? 7 : 10) && digits <= 15;
  return {
    fullName: fullName.trim() ? "" : en.form.missingName,
    phone: !phone.trim() ? en.form.missingPhone : validPhone ? "" : en.form.invalidPhone,
    email: email && (email.length > contactLimits.email || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) ? en.form.invalidEmail : "",
    questions: (questions?.length ?? 0) > contactLimits.questions ? en.form.longQuestions : "",
  };
}
