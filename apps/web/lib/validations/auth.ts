import { z } from "zod";
import { passwordSchema } from "@/lib/validations/password";
import { optionalPhoneSchema } from "@/lib/validations/phone";

export const loginSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

export const registerBusinessSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(80, "Nome muito longo"),
  email: z.string().trim().email("E-mail inválido"),
  phone: optionalPhoneSchema,
  password: passwordSchema,
  businessName: z
    .string()
    .trim()
    .min(2, "Nome do negócio muito curto")
    .max(80, "Nome do negócio muito longo"),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífen")
    .min(2)
    .max(48)
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterBusinessInput = z.infer<typeof registerBusinessSchema>;
