import { z } from "zod";

export const PHONE_ERROR_MESSAGES = {
  required: "Informe o telefone",
  invalid: "Telefone inválido. Use DDD + número (10 ou 11 dígitos)",
  invalidDdd: "DDD inválido",
  invalidMobile: "Celular com 11 dígitos deve começar com 9 após o DDD",
} as const;

/**
 * Normalizes a Brazilian phone number by removing formatting characters
 * and stripping an optional +55 / 55 country code when 12 or 13 digits are present.
 */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    return digits.slice(2);
  }
  return digits;
}

/**
 * Checks whether a DDD (2-digit Brazilian area code) is valid.
 */
export function isValidDdd(ddd: string): boolean {
  if (!/^\d{2}$/.test(ddd)) return false;
  const num = Number(ddd);
  return num >= 11 && num <= 99 && num % 10 !== 0;
}

/**
 * Validates a Brazilian phone number (landline 10 digits or mobile 11 digits)
 * with or without mask, and optional +55/55 country code.
 */
export function validateBrazilianPhone(value: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizePhone(value);

  if (!normalized) {
    return { valid: false, normalized, error: PHONE_ERROR_MESSAGES.required };
  }

  if (normalized.length !== 10 && normalized.length !== 11) {
    return { valid: false, normalized, error: PHONE_ERROR_MESSAGES.invalid };
  }

  const ddd = normalized.slice(0, 2);
  if (!isValidDdd(ddd)) {
    return { valid: false, normalized, error: PHONE_ERROR_MESSAGES.invalidDdd };
  }

  if (normalized.length === 11 && normalized[2] !== "9") {
    return { valid: false, normalized, error: PHONE_ERROR_MESSAGES.invalidMobile };
  }

  return { valid: true, normalized };
}

export function isValidBrazilianPhone(value: string): boolean {
  return validateBrazilianPhone(value).valid;
}

/**
 * Required Brazilian phone Zod schema.
 * Accepts masked or unmasked input, validates DDD and length, and transforms to normalized digits.
 */
export const phoneSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const result = validateBrazilianPhone(val);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.error ?? PHONE_ERROR_MESSAGES.invalid,
      });
    }
  })
  .transform((val) => normalizePhone(val));

/**
 * Optional Brazilian phone Zod schema.
 * Empty string or undefined becomes undefined; non-empty values are validated and normalized.
 */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === "" ? undefined : val))
  .superRefine((val, ctx) => {
    if (val === undefined) return;
    const result = validateBrazilianPhone(val);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.error ?? PHONE_ERROR_MESSAGES.invalid,
      });
    }
  })
  .transform((val) => (val === undefined ? undefined : normalizePhone(val)));
