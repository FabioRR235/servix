import test from "node:test";
import assert from "node:assert/strict";
import {
  getAppointmentConflictReason,
  toSaoPauloParts,
} from "../lib/schedule-conflicts";

test("toSaoPauloParts handles UTC-3 day transition", () => {
  // 2026-12-16 01:30 UTC is 2026-12-15 22:30 in America/Sao_Paulo
  const parts = toSaoPauloParts(new Date("2026-12-16T01:30:00.000Z"));
  assert.equal(parts.dateStr, "2026-12-15");
  assert.equal(parts.minutes, 22 * 60 + 30);
});

test("detects blocked_date conflict using Sao Paulo local date", () => {
  const reason = getAppointmentConflictReason(
    {
      startsAt: new Date("2026-12-16T01:30:00.000Z"), // 2026-12-15 22:30 SP
      endsAt: new Date("2026-12-16T02:00:00.000Z"),
    },
    { dates: ["2026-12-15"] },
  );
  assert.equal(reason, "blocked_date");
});

test("detects closed_day, outside_hours, and break_overlap", () => {
  const closed = getAppointmentConflictReason(
    {
      startsAt: new Date("2026-12-16T13:00:00.000Z"), // 10:00 SP (Wednesday = 3)
      endsAt: new Date("2026-12-16T13:30:00.000Z"),
    },
    {
      schedules: [
        { dayOfWeek: 3, isOpen: false, openTime: "09:00", closeTime: "18:00" },
      ],
    },
  );
  assert.equal(closed, "closed_day");

  const outside = getAppointmentConflictReason(
    {
      startsAt: new Date("2026-12-16T11:00:00.000Z"), // 08:00 SP
      endsAt: new Date("2026-12-16T11:30:00.000Z"),
    },
    {
      schedules: [
        { dayOfWeek: 3, isOpen: true, openTime: "09:00", closeTime: "18:00" },
      ],
    },
  );
  assert.equal(outside, "outside_hours");

  const brk = getAppointmentConflictReason(
    {
      startsAt: new Date("2026-12-16T15:15:00.000Z"), // 12:15 SP
      endsAt: new Date("2026-12-16T15:45:00.000Z"),
    },
    {
      breaks: [{ dayOfWeek: 3, startTime: "12:00", endTime: "13:00" }],
    },
  );
  assert.equal(brk, "break_overlap");
});
