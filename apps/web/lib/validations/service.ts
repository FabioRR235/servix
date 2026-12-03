import { z } from "zod";

export const serviceSchema = z.object({
  name: z.string().min(3),
  price: z.number().positive(),
  durationMinutes: z.number().positive(),
  isActive: z.boolean().default(true),
});