import { rawDb } from "@/lib/db";

const SAO_PAULO_TZ = "America/Sao_Paulo";

export interface ScheduleRuleInput {
  dayOfWeek: number;
  isOpen: boolean;
  startTime?: string;
  endTime?: string;
  openTime?: string;
  closeTime?: string;
}

export interface BreakRuleInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface AffectedAppointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  reason: "blocked_date" | "closed_day" | "outside_hours" | "break_overlap";
}

export interface FindAppointmentsAffectedInput {
  memberId: string;
  businessId?: string;
  dates?: string[];
  schedules?: ScheduleRuleInput[];
  breaks?: BreakRuleInput[];
  now?: Date;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function toSaoPauloParts(date: Date): {
  dateStr: string;
  dayOfWeek: number;
  minutes: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";

  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute"));

  const dateStr = `${year}-${month}-${day}`;
  const dayOfWeek = new Date(`${dateStr}T12:00:00Z`).getUTCDay();

  return {
    dateStr,
    dayOfWeek,
    minutes: hour * 60 + minute,
  };
}

export function getAppointmentConflictReason(
  appointment: { startsAt: Date; endsAt: Date },
  rules: {
    dates?: string[];
    schedules?: ScheduleRuleInput[];
    breaks?: BreakRuleInput[];
  },
): AffectedAppointment["reason"] | null {
  const start = toSaoPauloParts(appointment.startsAt);
  const end = toSaoPauloParts(appointment.endsAt);

  if (rules.dates?.includes(start.dateStr)) {
    return "blocked_date";
  }

  if (rules.schedules && rules.schedules.length > 0) {
    const dayRule = rules.schedules.find((s) => s.dayOfWeek === start.dayOfWeek);
    if (dayRule) {
      if (!dayRule.isOpen) {
        return "closed_day";
      }
      const openStr = dayRule.startTime ?? dayRule.openTime ?? "00:00";
      const closeStr = dayRule.endTime ?? dayRule.closeTime ?? "23:59";
      const openMin = timeToMinutes(openStr);
      const closeMin = timeToMinutes(closeStr);
      const endMin = end.dateStr !== start.dateStr ? 24 * 60 : end.minutes;
      if (start.minutes < openMin || endMin > closeMin) {
        return "outside_hours";
      }
    }
  }

  if (rules.breaks && rules.breaks.length > 0) {
    const endMin = end.dateStr !== start.dateStr ? 24 * 60 : end.minutes;
    const dayBreaks = rules.breaks.filter((b) => b.dayOfWeek === start.dayOfWeek);
    for (const brk of dayBreaks) {
      const brkStart = timeToMinutes(brk.startTime);
      const brkEnd = timeToMinutes(brk.endTime);
      if (start.minutes < brkEnd && endMin > brkStart) {
        return "break_overlap";
      }
    }
  }

  return null;
}

export async function findAppointmentsAffected(
  input: FindAppointmentsAffectedInput,
): Promise<AffectedAppointment[]> {
  const now = input.now ?? new Date();

  const appointments = await rawDb.appointment.findMany({
    where: {
      memberId: input.memberId,
      ...(input.businessId ? { businessId: input.businessId } : {}),
      status: { in: ["PENDING", "CONFIRMED"] },
      startsAt: { gte: now },
    },
    orderBy: { startsAt: "asc" },
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      status: true,
      client: {
        select: {
          name: true,
          phone: true,
          email: true,
        },
      },
      services: {
        select: {
          serviceId: true,
          durationMinutes: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  const affected: AffectedAppointment[] = [];

  for (const apt of appointments) {
    const reason = getAppointmentConflictReason(
      { startsAt: apt.startsAt, endsAt: apt.endsAt },
      {
        dates: input.dates,
        schedules: input.schedules,
        breaks: input.breaks,
      },
    );

    if (reason) {
      const firstService = apt.services[0];
      const totalDuration =
        apt.services.reduce((sum, s) => sum + s.durationMinutes, 0) ||
        Math.max(15, Math.round((apt.endsAt.getTime() - apt.startsAt.getTime()) / 60_000));

      affected.push({
        id: apt.id,
        startsAt: apt.startsAt.toISOString(),
        endsAt: apt.endsAt.toISOString(),
        status: apt.status,
        clientName: apt.client.name,
        clientPhone: apt.client.phone,
        clientEmail: apt.client.email,
        serviceId: firstService?.serviceId ?? "",
        serviceName:
          apt.services.map((s) => s.service.name).join(", ") || "Serviço",
        durationMin: totalDuration,
        reason,
      });
    }
  }

  return affected;
}
