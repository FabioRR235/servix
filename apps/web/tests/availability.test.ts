import assert from "node:assert/strict";
import test from "node:test";
import {
  calcularDuracaoTotal,
  calcularHorarios,
  zonedDateTimeToUtc,
} from "../lib/availability";

const BASE_SCHEDULES = [
  {
    dayOfWeek: 1, // Monday
    isOpen: true,
    startTime: "09:00",
    endTime: "12:00",
    slotIntervalMinutes: 30,
  },
  {
    dayOfWeek: 0, // Sunday
    isOpen: false,
    startTime: "09:00",
    endTime: "18:00",
    slotIntervalMinutes: 30,
  },
];

test("returns empty array on closed day", () => {
  const slots = calcularHorarios({
    date: "2027-01-10", // Sunday
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: [],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });
  assert.deepEqual(slots, []);
});

test("returns empty array on blocked date", () => {
  const slots = calcularHorarios({
    date: "2027-01-11", // Monday
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: ["2027-01-11"],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });
  assert.deepEqual(slots, []);
});

test("excludes slots where service duration does not fit before a break", () => {
  const slots = calcularHorarios({
    date: "2027-01-11", // Monday 09:00-12:00
    durationMinutes: 60,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [{ dayOfWeek: 1, startTime: "10:00", endTime: "11:00" }],
    blockedDates: [],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });
  // 09:00 fits (09:00-10:00), 09:30 overlaps break, 10:00/10:30 overlap break, 11:00 fits (11:00-12:00)
  assert.deepEqual(slots, ["09:00", "11:00"]);
});

test("respects existing appointments in business timezone and ignores CANCELED", () => {
  const apptStart = zonedDateTimeToUtc("2027-01-11", "09:30", "America/Sao_Paulo");
  const apptEnd = new Date(apptStart.getTime() + 60 * 60_000);

  const canceledStart = zonedDateTimeToUtc("2027-01-11", "11:00", "America/Sao_Paulo");
  const canceledEnd = new Date(canceledStart.getTime() + 30 * 60_000);

  const slots = calcularHorarios({
    date: "2027-01-11",
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: [],
    existingAppointments: [
      { startsAt: apptStart, endsAt: apptEnd, status: "CONFIRMED" },
      { startsAt: canceledStart, endsAt: canceledEnd, status: "CANCELED" },
    ],
    now: new Date("2027-01-01T00:00:00Z"),
  });

  // 09:00 free, 09:30 & 10:00 occupied, 10:30 free, 11:00 free (canceled), 11:30 free
  assert.deepEqual(slots, ["09:00", "10:30", "11:00", "11:30"]);
});

test("excludes past slots relative to `now` in UTC", () => {
  // 09:15 local in America/Sao_Paulo (UTC-3) = 12:15Z
  const now = zonedDateTimeToUtc("2027-01-11", "09:15", "America/Sao_Paulo");

  const slots = calcularHorarios({
    date: "2027-01-11",
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: [],
    existingAppointments: [],
    now,
  });

  assert.equal(slots.includes("09:00"), false);
  assert.equal(slots[0], "09:30");
});

test("sums duration of multiple services (Corte 60 + Barba 30 = 90 min) and prevents crossing close time", () => {
  const durationMinutes = calcularDuracaoTotal([
    { durationMinutes: 60 },
    { durationMinutes: 30 },
  ]);
  assert.equal(durationMinutes, 90);

  const slots = calcularHorarios({
    date: "2027-01-11", // Monday 09:00-12:00
    durationMinutes,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: [],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });

  // 09:00-10:30, 09:30-11:00, 10:00-11:30, 10:30-12:00 fit.
  // 11:00-12:30 and 11:30-13:00 exceed closing time (12:00).
  assert.deepEqual(slots, ["09:00", "09:30", "10:00", "10:30"]);
});

test("allows consecutive back-to-back appointments without gap", () => {
  const firstStart = zonedDateTimeToUtc("2027-01-11", "09:00", "America/Sao_Paulo");
  const firstEnd = new Date(firstStart.getTime() + 60 * 60_000); // 10:00

  const slots = calcularHorarios({
    date: "2027-01-11", // Monday 09:00-12:00
    durationMinutes: 60,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [],
    blockedDates: [],
    existingAppointments: [
      { startsAt: firstStart, endsAt: firstEnd, status: "CONFIRMED" },
    ],
    now: new Date("2027-01-01T00:00:00Z"),
  });

  // 10:00-11:00, 10:30-11:30, 11:00-12:00 fit cleanly right after 09:00-10:00
  assert.deepEqual(slots, ["10:00", "10:30", "11:00"]);
});

test("prevents bookings from crossing multiple breaks (lunch + rest)", () => {
  const slots = calcularHorarios({
    date: "2027-01-11", // Monday 09:00-12:00
    durationMinutes: 60,
    timezone: "America/Sao_Paulo",
    schedules: BASE_SCHEDULES,
    breaks: [
      { dayOfWeek: 1, startTime: "10:00", endTime: "10:15" },
      { dayOfWeek: 1, startTime: "11:00", endTime: "11:30" },
    ],
    blockedDates: [],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });

  // 09:00-10:00 fits right before rest break; all other 60-min windows hit a break or close time
  assert.deepEqual(slots, ["09:00"]);
});
