import type { Break, DayConfig } from "../../types/index";

// ─── Time helpers ─────────────────────────────────────────────────────────────

export const uid = () => Math.random().toString(36).slice(2, 9);

export const timeToMinutes = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const minutesToTime = (mins: number): string => {
  const h = Math.floor(mins / 60).toString().padStart(2, "0");
  const m = (mins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
};

/** Returns true if end is strictly after start */
export const validateTime = (start: string, end: string): boolean =>
  timeToMinutes(end) > timeToMinutes(start);

/** Returns true if [ns, ne) overlaps any existing break (optionally excluding one by id) */
export const hasOverlap = (
  breaks: Break[],
  ns: number,
  ne: number,
  excludeId?: string,
): boolean =>
  breaks.some((b) => {
    if (b.id === excludeId) return false;
    const bs = timeToMinutes(b.start);
    const be = timeToMinutes(b.end);
    return ns < be && ne > bs;
  });

/**
 * Generates all available slot start-times for a day, respecting breaks.
 * Returns empty array when the day is inactive or blocked.
 */
export const generateSlots = (day: DayConfig, intervalMins: number): string[] => {
  if (!day.active || day.blocked) return [];

  const slots: string[] = [];
  const open  = timeToMinutes(day.open);
  const close = timeToMinutes(day.close);

  for (let t = open; t + intervalMins <= close; t += intervalMins) {
    const slotEnd = t + intervalMins;
    const blocked = day.breaks.some((b) => {
      const bs = timeToMinutes(b.start);
      const be = timeToMinutes(b.end);
      return t < be && slotEnd > bs;
    });
    if (!blocked) slots.push(minutesToTime(t));
  }
  return slots;
};

/**
 * Formats a YYYY-MM-DD date string to Brazilian locale with weekday.
 * The `T00:00` suffix prevents timezone offset issues.
 */
export const formatDateBR = (dateStr: string): string =>
  new Date(dateStr + "T00:00").toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });