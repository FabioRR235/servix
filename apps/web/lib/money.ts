import type { Prisma } from "@prisma/client";

/**
 * Converts a Prisma Decimal, number, or numeric string to a plain JS number
 * rounded to 2 decimal places for safe JSON serialization and arithmetic.
 */
export function toMoneyNumber(
  value: Prisma.Decimal | number | string | null | undefined,
): number {
  if (value === null || value === undefined) return 0;
  const num = typeof value === "number" ? value : Number(value);
  return Math.round(num * 100) / 100;
}
