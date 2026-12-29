import { z } from "zod";
import { phoneSchema } from "@/lib/validations/phone";

export const createPublicBookingSchema = z.object({
  clientName: z.string().trim().min(2, "Nome obrigatório").max(80),
  clientPhone: phoneSchema,
  clientEmail: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  serviceIds: z.array(z.string().min(1)).min(1, "Selecione ao menos um serviço"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido"),
  memberId: z.string().min(1).optional(),
  notes: z.string().max(500).optional(),
  captchaToken: z.string().optional(),
});

export const updateAppointmentSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELED", "NO_SHOW"])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "WAIVED"]).optional(),
  paymentMethod: z
    .enum(["PIX", "CASH", "CREDIT_CARD", "DEBIT_CARD", "ON_CREDIT"])
    .nullable()
    .optional(),
  notes: z.string().max(500).optional(),
});

export const scheduleDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  slotIntervalMinutes: z.number().int().min(5).max(120).default(30),
});

export const breakSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const updateScheduleSchema = z.object({
  memberId: z.string().min(1).optional(),
  schedules: z.array(scheduleDaySchema),
  breaks: z.array(breakSchema).default([]),
  blockedDates: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().max(120).optional(),
      }),
    )
    .default([]),
});

export const cashClosingAppointmentUpdateSchema = z.object({
  appointmentId: z.string().min(1),
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELED", "NO_SHOW"]),
  paymentStatus: z.enum(["PENDING", "PAID", "WAIVED"]),
  paymentMethod: z
    .enum(["PIX", "CASH", "CREDIT_CARD", "DEBIT_CARD", "ON_CREDIT"])
    .nullable()
    .optional(),
});

export const createCashClosingSchema = z.object({
  businessDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
    .optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
  updates: z.array(cashClosingAppointmentUpdateSchema).optional(),
});
