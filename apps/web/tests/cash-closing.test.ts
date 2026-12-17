import assert from "node:assert/strict";
import test from "node:test";
import {
  computePendingCashClosings,
  getBusinessDateString,
  getBusinessDayUtcRange,
} from "../lib/cash-closing";

test("getBusinessDateString and getBusinessDayUtcRange respect business timezone across UTC midnight", () => {
  // 2026-12-17 01:30 UTC is still 2026-12-16 22:30 in America/Sao_Paulo (UTC-3)
  const lateNightSp = new Date("2026-12-17T01:30:00.000Z");
  assert.equal(getBusinessDateString(lateNightSp, "America/Sao_Paulo"), "2026-12-16");

  const range = getBusinessDayUtcRange("2026-12-16", "America/Sao_Paulo");
  assert.equal(range.startsAt.toISOString(), "2026-12-16T03:00:00.000Z");
  assert.equal(range.endsAt.toISOString(), "2026-12-17T02:59:59.999Z");
});

test("computePendingCashClosings returns multiple missed days individually in chronological order", () => {
  const now = new Date("2026-12-17T15:00:00.000Z"); // 12:00 in Sao Paulo

  const pending = computePendingCashClosings({
    timezone: "America/Sao_Paulo",
    now,
    closedDates: ["2026-12-13"],
    lastClosedDate: "2026-12-13",
    appointments: [
      // 2026-12-13 (already closed -> ignored)
      {
        startsAt: new Date("2026-12-13T14:00:00.000Z"),
        status: "COMPLETED",
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        services: [{ price: 100 }],
      },
      // 2026-12-14 (missed day 1)
      {
        startsAt: new Date("2026-12-14T14:00:00.000Z"),
        status: "COMPLETED",
        paymentStatus: "PAID",
        paymentMethod: "CASH",
        services: [{ price: 80 }],
      },
      // 2026-12-15 (only CANCELED and NO_SHOW -> off/no-movement -> skipped)
      {
        startsAt: new Date("2026-12-15T14:00:00.000Z"),
        status: "CANCELED",
        paymentStatus: "PENDING",
        services: [{ price: 50 }],
      },
      {
        startsAt: new Date("2026-12-15T16:00:00.000Z"),
        status: "NO_SHOW",
        paymentStatus: "PENDING",
        services: [{ price: 60 }],
      },
      // 2026-12-16 (missed day 2: includes late-night SP appointment at 22:30 -> 2026-12-17T01:30Z)
      {
        startsAt: new Date("2026-12-16T15:00:00.000Z"),
        status: "COMPLETED",
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        services: [{ price: 120 }],
      },
      {
        startsAt: new Date("2026-12-17T01:30:00.000Z"), // 22:30 SP on 2026-12-16
        status: "COMPLETED",
        paymentStatus: "PAID",
        paymentMethod: "CREDIT_CARD",
        services: [{ price: 200 }],
      },
      {
        startsAt: new Date("2026-12-16T18:00:00.000Z"),
        status: "COMPLETED",
        paymentStatus: "PENDING",
        services: [{ price: 70 }],
      },
      // 2026-12-17 (today -> not pending yet)
      {
        startsAt: new Date("2026-12-17T14:00:00.000Z"),
        status: "COMPLETED",
        paymentStatus: "PAID",
        paymentMethod: "PIX",
        services: [{ price: 90 }],
      },
    ],
  });

  assert.equal(pending.length, 2);

  assert.equal(pending[0]?.businessDate, "2026-12-14");
  assert.equal(pending[0]?.totalAmount, 80);
  assert.equal(pending[0]?.cashAmount, 80);
  assert.equal(pending[0]?.appointmentsCount, 1);

  assert.equal(pending[1]?.businessDate, "2026-12-16");
  assert.equal(pending[1]?.totalAmount, 320); // 120 PIX + 200 CREDIT_CARD (70 PENDING excluded from received)
  assert.equal(pending[1]?.pixAmount, 120);
  assert.equal(pending[1]?.cardAmount, 200);
  assert.equal(pending[1]?.pendingAmount, 70);
  assert.equal(pending[1]?.appointmentsCount, 3);
});
