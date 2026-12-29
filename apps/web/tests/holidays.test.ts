import assert from "node:assert/strict";
import test from "node:test";
import { calcularHorarios } from "../lib/availability";
import {
  getEasterDate,
  getNationalHoliday,
  getNationalHolidays,
  isNationalHoliday,
} from "../lib/holidays";

const MONDAY_SCHEDULE = [
  {
    dayOfWeek: 1,
    isOpen: true,
    startTime: "09:00",
    endTime: "18:00",
    slotIntervalMinutes: 30,
  },
  {
    dayOfWeek: 2,
    isOpen: true,
    startTime: "09:00",
    endTime: "18:00",
    slotIntervalMinutes: 30,
  },
  {
    dayOfWeek: 5,
    isOpen: true,
    startTime: "09:00",
    endTime: "18:00",
    slotIntervalMinutes: 30,
  },
];

test("getEasterDate computes accurate Easter Sunday across multiple years", () => {
  assert.equal(getEasterDate(2025).toISOString().slice(0, 10), "2025-04-20");
  assert.equal(getEasterDate(2026).toISOString().slice(0, 10), "2026-04-05");
  assert.equal(getEasterDate(2027).toISOString().slice(0, 10), "2027-03-28");
  assert.equal(getEasterDate(2028).toISOString().slice(0, 10), "2028-04-16");
});

test("getNationalHolidays includes fixed holidays and movable Good Friday, excluding pontos facultativos", () => {
  const holidays2027 = getNationalHolidays(2027);
  const dates = holidays2027.map((h) => h.date);

  // Fixed national holidays
  assert.equal(dates.includes("2027-01-01"), true);
  assert.equal(dates.includes("2027-04-21"), true);
  assert.equal(dates.includes("2027-05-01"), true);
  assert.equal(dates.includes("2027-09-07"), true);
  assert.equal(dates.includes("2027-10-12"), true);
  assert.equal(dates.includes("2027-11-02"), true);
  assert.equal(dates.includes("2027-11-15"), true);
  assert.equal(dates.includes("2027-11-20"), true);
  assert.equal(dates.includes("2027-12-25"), true);

  // Movable national holiday (Good Friday 2027 = Easter 2027-03-28 minus 2 days)
  const goodFriday = getNationalHoliday("2027-03-26");
  assert.ok(goodFriday);
  assert.equal(goodFriday.isMovable, true);

  // Pontos facultativos must NOT be treated as national holidays
  // Carnaval 2027: 2027-02-09 (Tuesday), Corpus Christi 2027: 2027-05-27
  assert.equal(isNationalHoliday("2027-02-09"), false);
  assert.equal(isNationalHoliday("2027-05-27"), false);
});

test("calcularHorarios blocks national holidays automatically when enabled", () => {
  // 2027-03-26 is Good Friday (Friday, dayOfWeek 5)
  const slots = calcularHorarios({
    date: "2027-03-26",
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: MONDAY_SCHEDULE,
    breaks: [],
    blockedDates: [],
    blockNationalHolidays: true,
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });
  assert.deepEqual(slots, []);
});

test("calcularHorarios allows booking on national holiday when admin configures an exception", () => {
  // 2027-03-26 is Good Friday (Friday, dayOfWeek 5)
  const slots = calcularHorarios({
    date: "2027-03-26",
    durationMinutes: 30,
    timezone: "America/Sao_Paulo",
    schedules: MONDAY_SCHEDULE,
    breaks: [],
    blockedDates: [],
    blockNationalHolidays: true,
    holidayExceptions: ["2027-03-26"],
    existingAppointments: [],
    now: new Date("2027-01-01T00:00:00Z"),
  });
  assert.equal(slots.length > 0, true);
  assert.equal(slots[0], "09:00");
});
