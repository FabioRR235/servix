import { zonedDateTimeToUtc } from "@/lib/availability";
import { rawDb, scopedDb } from "@/lib/db";
import {
  calculateFinancialTotals,
  isAppointmentPaid,
  type FinancialAppointmentLike,
} from "@/lib/financial-rules";

export type PendingCashClosingDay = {
  businessDate: string; // YYYY-MM-DD in business timezone
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
  totalAmount: number;
  cashAmount: number;
  pixAmount: number;
  cardAmount: number;
  otherAmount: number;
  expectedAmount: number;
  pendingAmount: number;
  waivedAmount: number;
  appointmentsCount: number;
  paidAppointmentsCount: number;
  unresolvedAppointmentsCount: number;
};

export type CashClosingAppointmentInput = FinancialAppointmentLike & {
  startsAt: Date;
};

/**
 * Formats a UTC Date as "YYYY-MM-DD" in the business's IANA timezone.
 */
export function getBusinessDateString(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  return `${map.year}-${map.month}-${map.day}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return dt.toISOString().slice(0, 10);
}

export function businessDateStringToDbDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function dbDateToDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Returns the UTC [startsAt, endsAt] bounds for a calendar day ("YYYY-MM-DD")
 * in the business's timezone.
 */
export function getBusinessDayUtcRange(
  dateStr: string,
  timezone: string,
): { startsAt: Date; endsAt: Date } {
  const startsAt = zonedDateTimeToUtc(dateStr, "00:00", timezone);
  const nextDateStr = addDaysToDateString(dateStr, 1);
  const nextStart = zonedDateTimeToUtc(nextDateStr, "00:00", timezone);
  const endsAt = new Date(nextStart.getTime() - 1);
  return { startsAt, endsAt };
}

/**
 * Computes individual pending cash-closing days in chronological order.
 * - Only considers days strictly prior to "today" in `timezone`.
 * - Skips days already closed or days with no active/completed appointments (off days / no movement).
 */
export function computePendingCashClosings(params: {
  timezone: string;
  now?: Date;
  closedDates: string[];
  lastClosedDate?: string | null;
  appointments: CashClosingAppointmentInput[];
}): PendingCashClosingDay[] {
  const {
    timezone,
    now = new Date(),
    closedDates,
    lastClosedDate = null,
    appointments,
  } = params;

  const todayStr = getBusinessDateString(now, timezone);
  const closedSet = new Set(closedDates);
  const byDay = new Map<string, CashClosingAppointmentInput[]>();

  for (const appt of appointments) {
    if (
      appt.status === "CANCELED" ||
      appt.status === "CANCELLED" ||
      appt.status === "NO_SHOW"
    ) {
      continue;
    }

    const dayStr = getBusinessDateString(appt.startsAt, timezone);
    if (dayStr >= todayStr) continue;
    if (lastClosedDate && dayStr <= lastClosedDate) continue;
    if (closedSet.has(dayStr)) continue;

    const list = byDay.get(dayStr);
    if (list) {
      list.push(appt);
    } else {
      byDay.set(dayStr, [appt]);
    }
  }

  const sortedDays = Array.from(byDay.keys()).sort((a, b) => a.localeCompare(b));

  return sortedDays.map((dayStr) => {
    const dayAppointments = byDay.get(dayStr) ?? [];
    const totals = calculateFinancialTotals(dayAppointments);
    const { startsAt, endsAt } = getBusinessDayUtcRange(dayStr, timezone);

    return {
      businessDate: dayStr,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      totalAmount: totals.received,
      cashAmount: totals.cashAmount,
      pixAmount: totals.pixAmount,
      cardAmount: totals.cardAmount,
      otherAmount: totals.otherAmount,
      expectedAmount: totals.expected,
      pendingAmount: totals.pending,
      waivedAmount: totals.waived,
      appointmentsCount: dayAppointments.length,
      paidAppointmentsCount: dayAppointments.filter((a) => isAppointmentPaid(a))
        .length,
      unresolvedAppointmentsCount: dayAppointments.filter(
        (a) => a.status !== "COMPLETED",
      ).length,
    };
  });
}

export async function getPendingCashClosingsForBusiness(
  businessId: string,
  timezone?: string,
  now = new Date(),
): Promise<PendingCashClosingDay[]> {
  let effectiveTimezone = timezone;
  if (!effectiveTimezone) {
    const business = await rawDb.business.findUnique({
      where: { id: businessId },
      select: { timezone: true },
    });
    effectiveTimezone = business?.timezone ?? "America/Sao_Paulo";
  }

  const db = scopedDb(businessId);
  const closings = await db.cashClosing.findMany({
    orderBy: { businessDate: "desc" },
    select: { businessDate: true },
  });

  const closedDates = closings.map((c) => dbDateToDateString(c.businessDate));
  const lastClosedDate = closedDates[0] ?? null;

  const todayStr = getBusinessDateString(now, effectiveTimezone);
  const { startsAt: todayStartUtc } = getBusinessDayUtcRange(
    todayStr,
    effectiveTimezone,
  );

  let afterUtc: Date | undefined;
  if (lastClosedDate) {
    const scanFrom = addDaysToDateString(lastClosedDate, 1);
    afterUtc = getBusinessDayUtcRange(scanFrom, effectiveTimezone).startsAt;
  }

  const appointments = await db.appointment.findMany({
    where: {
      status: { notIn: ["CANCELED", "NO_SHOW"] },
      startsAt: {
        ...(afterUtc ? { gte: afterUtc } : {}),
        lt: todayStartUtc,
      },
    },
    include: { services: true },
  });

  return computePendingCashClosings({
    timezone: effectiveTimezone,
    now,
    closedDates,
    lastClosedDate,
    appointments,
  });
}
