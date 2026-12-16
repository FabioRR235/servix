import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 100;

export const PASSWORD_REQUIREMENTS_MESSAGE =
  "A senha deve ter pelo menos 8 caracteres, incluindo letra maiúscula, minúscula e caractere especial";

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_REQUIREMENTS_MESSAGE)
  .max(PASSWORD_MAX_LENGTH, "Senha muito longa")
  .refine((value) => /[A-Z]/.test(value), PASSWORD_REQUIREMENTS_MESSAGE)
  .refine((value) => /[a-z]/.test(value), PASSWORD_REQUIREMENTS_MESSAGE)
  .refine((value) => /[^A-Za-z0-9\s]/.test(value), PASSWORD_REQUIREMENTS_MESSAGE);

export function getPasswordRequirements(password: string) {
  return [
    {
      id: "minLength",
      label: "Mínimo de 8 caracteres",
      met: password.length >= PASSWORD_MIN_LENGTH,
    },
    {
      id: "lowercase",
      label: "Pelo menos uma letra minúscula",
      met: /[a-z]/.test(password),
    },
    {
      id: "uppercase",
      label: "Pelo menos uma letra maiúscula",
      met: /[A-Z]/.test(password),
    },
    {
      id: "special",
      label: "Pelo menos um caractere especial",
      met: /[^A-Za-z0-9\s]/.test(password),
    },
  ];
}

export function isPasswordValid(password: string): boolean {
  return passwordSchema.safeParse(password).success;
}

export function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  const result = passwordSchema.safeParse(password);
  if (result.success) {
    return { valid: true };
  }
  return {
    valid: false,
    error: result.error.issues[0]?.message ?? PASSWORD_REQUIREMENTS_MESSAGE,
  };
}
