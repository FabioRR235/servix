import { normalizePhone } from "@/lib/validations/phone";

/**
 * Formats a normalized (or raw) Brazilian phone number for display.
 * - 11 digits: (XX) XXXXX-XXXX
 * - 10 digits: (XX) XXXX-XXXX
 * - Other: returns original string (or empty string if null/undefined)
 */
export function formatPhone(value: string | null | undefined): string {
  if (!value) return "";
  const digits = normalizePhone(value);

  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return value;
}

/**
 * Applies a dynamic Brazilian phone mask while typing.
 * Supports up to 11 digits (landline 10 digits, mobile 11 digits).
 */
export function maskPhoneInput(value: string): string {
  const rawDigits = value.replace(/\D/g, "");
  const digits =
    (rawDigits.length === 12 || rawDigits.length === 13) && rawDigits.startsWith("55")
      ? rawDigits.slice(2, 13)
      : rawDigits.slice(0, 11);

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}
