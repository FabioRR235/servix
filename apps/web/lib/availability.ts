import { isNationalHoliday } from "./holidays";

export type ScheduleWindow = {
  dayOfWeek: number;
  isOpen: boolean;
  startTime: string;
  endTime: string;
  slotIntervalMinutes: number;
};

export type BreakWindow = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

export type ExistingAppointmentRange = {
  startsAt: Date;
  endsAt: Date;
  status: string;
  pendingExpiresAt?: Date | null;
};

export type CalculateAvailabilityInput = {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  timezone: string;
  schedules: ScheduleWindow[];
  breaks: BreakWindow[];
  blockedDates: string[]; // YYYY-MM-DD[]
  blockNationalHolidays?: boolean;
  holidayExceptions?: string[]; // YYYY-MM-DD[] where the business chose to open despite a national holiday
  existingAppointments: ExistingAppointmentRange[];
  now?: Date;
};

/**
 * Sums the duration (in minutes) of all selected services.
 * Shared single source of truth for both availability queries and booking creation.
 */
export function calcularDuracaoTotal(
  services: Array<{ durationMinutes: number }>,
): number {
  return services.reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timezone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timezone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    formatterCache.set(timezone, fmt);
  }
  return fmt;
}

/**
 * Computes the UTC offset in minutes for a given UTC instant and IANA timezone.
 */
function getTimezoneOffsetMinutes(utcDate: Date, timezone: string): number {
  const parts = getFormatter(timezone).formatToParts(utcDate);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    hour,
    map.minute,
    map.second,
  );
  return Math.round((asUtc - utcDate.getTime()) / 60_000);
}

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:mm") in `timezone` to a UTC Date.
 */
export function zonedDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timezone: string,
): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  const naiveUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offset1 = getTimezoneOffsetMinutes(naiveUtc, timezone);
  const candidate = new Date(naiveUtc.getTime() - offset1 * 60_000);
  const offset2 = getTimezoneOffsetMinutes(candidate, timezone);
  if (offset2 !== offset1) {
    return new Date(naiveUtc.getTime() - offset2 * 60_000);
  }
  return candidate;
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isWithinBookingWindow(
  dateStr: string,
  timezone: string,
  maxDaysAhead = 90,
  now = new Date(),
): boolean {
  if (!isValidCalendarDate(dateStr)) return false;
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of todayParts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const todayStr = `${map.year}-${map.month}-${map.day}`;
  if (dateStr < todayStr) return false;

  const targetMs = Date.parse(`${dateStr}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const diffDays = (targetMs - todayMs) / (24 * 60 * 60_000);
  return diffDays <= maxDaysAhead;
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Pure function that computes available start times ("HH:mm") for a given date,
 * duration, business timezone, schedule config, breaks, blocked dates, and appointments.
 */
export function calcularHorarios(input: CalculateAvailabilityInput): string[] {
  const {
    date,
    durationMinutes,
    timezone,
    schedules,
    breaks,
    blockedDates,
    blockNationalHolidays = false,
    holidayExceptions = [],
    existingAppointments,
    now = new Date(),
  } = input;

  if (durationMinutes <= 0) return [];
  if (blockedDates.includes(date)) return [];
  if (
    blockNationalHolidays &&
    isNationalHoliday(date) &&
    !holidayExceptions.includes(date)
  ) {
    return [];
  }

  const dayOfWeek = getDayOfWeekFromDateStr(date);
  const schedule = schedules.find((s) => s.dayOfWeek === dayOfWeek);
  if (!schedule || !schedule.isOpen) return [];

  const openMinutes = parseTimeToMinutes(schedule.startTime);
  const closeMinutes = parseTimeToMinutes(schedule.endTime);
  const step = Math.max(5, schedule.slotIntervalMinutes || 30);

  if (closeMinutes <= openMinutes || openMinutes + durationMinutes > closeMinutes) {
    return [];
  }

  const dayBreaks = breaks
    .filter((b) => b.dayOfWeek === dayOfWeek)
    .map((b) => ({
      start: parseTimeToMinutes(b.startTime),
      end: parseTimeToMinutes(b.endTime),
    }));

  const activeAppointments = existingAppointments.filter((a) => {
    if (a.status === "CANCELED" || a.status === "NO_SHOW") return false;
    if (
      a.status === "PENDING" &&
      a.pendingExpiresAt &&
      a.pendingExpiresAt <= now
    ) {
      return false;
    }
    return true;
  });

  const slots: string[] = [];

  for (
    let startMin = openMinutes;
    startMin + durationMinutes <= closeMinutes;
    startMin += step
  ) {
    const endMin = startMin + durationMinutes;

    const hitsBreak = dayBreaks.some(
      (brk) => startMin < brk.end && endMin > brk.start,
    );
    if (hitsBreak) continue;

    const timeStr = minutesToTime(startMin);
    const slotStartUtc = zonedDateTimeToUtc(date, timeStr, timezone);
    const slotEndUtc = new Date(slotStartUtc.getTime() + durationMinutes * 60_000);

    if (slotStartUtc <= now) continue;

    const hitsAppointment = activeAppointments.some(
      (appt) => slotStartUtc < appt.endsAt && slotEndUtc > appt.startsAt,
    );
    if (hitsAppointment) continue;

    slots.push(timeStr);
  }

  return slots;
}
