import assert from "node:assert/strict";
import test from "node:test";
import {
  appointmentsToFinancialTransactions,
  cashClosingsToFinancialTransactions,
  filterFinancialTransactions,
  summarizeFinancialTransactions,
} from "../adapters/financial.adapter";
import { calculateFinancialSummary } from "../lib/calculateFinancialSummary";
import { calculateFinancialTotals } from "../lib/financial-rules";
import type { Appointment, AppointmentSummary, Client } from "../types";

test("calculateFinancialTotals excludes CANCELED/NO_SHOW, separates PAID/PENDING/WAIVED, and ignores non-COMPLETED as received", () => {
  const result = calculateFinancialTotals([
    // Realized & paid
    {
      status: "COMPLETED",
      paymentStatus: "PAID",
      paymentMethod: "PIX",
      services: [{ price: 100 }],
    },
    // Completed but still pending payment
    {
      status: "COMPLETED",
      paymentStatus: "PENDING",
      paymentMethod: null,
      services: [{ price: 60 }],
    },
    // Completed and waived (not received, not pending, not expected)
    {
      status: "COMPLETED",
      paymentStatus: "WAIVED",
      paymentMethod: null,
      services: [{ price: 40 }],
    },
    // Scheduled (not completed): expected, but not realized revenue or pending payment
    {
      status: "CONFIRMED",
      paymentStatus: "PAID",
      paymentMethod: "CASH",
      services: [{ price: 80 }],
    },
    // Canceled: completely excluded
    {
      status: "CANCELED",
      paymentStatus: "PAID",
      paymentMethod: "PIX",
      services: [{ price: 200 }],
    },
    // No-show: completely excluded
    {
      status: "NO_SHOW",
      paymentStatus: "PENDING",
      paymentMethod: null,
      services: [{ price: 150 }],
    },
  ]);

  assert.equal(result.received, 100);
  assert.equal(result.pending, 60);
  assert.equal(result.waived, 40);
  assert.equal(result.expected, 240); // 100 + 60 + 80
  assert.equal(result.pixAmount, 100);
  assert.equal(result.cashAmount, 0);
});

test("financial adapter excludes CANCELLED and NO_SHOW and separates COMPLETED PAID vs PENDING vs WAIVED", () => {
  const clients: Client[] = [
    { id: "c1", name: "Maria", phone: "11999990000" },
  ];
  const appointments: Appointment[] = [
    {
      id: "a1",
      clientId: "c1",
      services: [{ id: "s1", name: "Corte", price: 50, durationMinutes: 30, isActive: true }],
      startsAt: "2026-12-17T10:00:00.000Z",
      status: "COMPLETED",
      paymentStatus: "PAID",
      paymentMethod: "CASH",
      isReviewed: false,
    },
    {
      id: "a2",
      clientId: "c1",
      services: [{ id: "s1", name: "Corte", price: 70, durationMinutes: 30, isActive: true }],
      startsAt: "2026-12-17T11:00:00.000Z",
      status: "COMPLETED",
      paymentStatus: "PENDING",
      isReviewed: false,
    },
    {
      id: "a3",
      clientId: "c1",
      services: [{ id: "s1", name: "Corte", price: 30, durationMinutes: 30, isActive: true }],
      startsAt: "2026-12-17T12:00:00.000Z",
      status: "COMPLETED",
      paymentStatus: "WAIVED",
      isReviewed: false,
    },
    {
      id: "a4",
      clientId: "c1",
      services: [{ id: "s1", name: "Corte", price: 90, durationMinutes: 30, isActive: true }],
      startsAt: "2026-12-17T13:00:00.000Z",
      status: "NO_SHOW",
      paymentStatus: "PENDING",
      isReviewed: false,
    },
    {
      id: "a5",
      clientId: "c1",
      services: [{ id: "s1", name: "Corte", price: 120, durationMinutes: 30, isActive: true }],
      startsAt: "2026-12-17T14:00:00.000Z",
      status: "CANCELLED",
      paymentStatus: "PENDING",
      isReviewed: false,
    },
  ];

  const transactions = appointmentsToFinancialTransactions(appointments, clients);
  assert.equal(transactions.length, 3);
  assert.equal(transactions[0]?.paymentMethod, "CASH");

  const summary = summarizeFinancialTransactions(transactions);
  assert.equal(summary.receivedAmount, 50);
  assert.equal(summary.pendingAmount, 70);
  assert.equal(summary.expectedAmount, 120);
  assert.equal(summary.paidCount, 1);
  assert.equal(summary.pendingCount, 1);
});

test("calculateFinancialSummary only counts COMPLETED PAID as received and COMPLETED PENDING as pending", () => {
  const summaries: AppointmentSummary[] = [
    {
      id: "1",
      clientId: "c1",
      clientName: "Ana",
      serviceNames: ["Escova"],
      startsAt: "2026-12-17T10:00:00.000Z",
      endsAt: "2026-12-17T11:00:00.000Z",
      durationMinutes: 60,
      status: "COMPLETED",
      paymentStatus: "PAID",
      paymentMethod: "PIX",
      totalAmount: 100,
    },
    {
      id: "2",
      clientId: "c1",
      clientName: "Bia",
      serviceNames: ["Manicure"],
      startsAt: "2026-12-17T11:00:00.000Z",
      endsAt: "2026-12-17T12:00:00.000Z",
      durationMinutes: 60,
      status: "SCHEDULED",
      paymentStatus: "PENDING",
      paymentMethod: null,
      totalAmount: 50,
    },
    {
      id: "3",
      clientId: "c1",
      clientName: "Carla",
      serviceNames: ["Corte"],
      startsAt: "2026-12-17T12:00:00.000Z",
      endsAt: "2026-12-17T13:00:00.000Z",
      durationMinutes: 60,
      status: "NO_SHOW",
      paymentStatus: "PENDING",
      paymentMethod: null,
      totalAmount: 80,
    },
  ];

  const summary = calculateFinancialSummary(summaries);
  assert.equal(summary.totalReceived, 100);
  assert.equal(summary.totalPending, 0);
  assert.equal(summary.totalExpected, 150);
  assert.equal(summary.noShow, 1);
});

test("cashClosingsToFinancialTransactions deduplicates by appointmentId, excludes canceled/no-show, and filters by businessDate and paymentMethod", () => {
  const transactions = cashClosingsToFinancialTransactions([
    {
      id: "closing-1",
      businessDate: "2026-12-20",
      items: [
        {
          id: "item-1",
          appointmentId: "appt-1",
          clientName: "Ana",
          serviceNames: ["Corte"],
          appointmentStatus: "COMPLETED",
          paymentStatus: "PAID",
          paymentMethod: "PIX",
          amount: 100,
          startsAt: "2026-12-21T01:00:00.000Z", // UTC next day, businessDate is still 2026-12-20
        },
        {
          id: "item-2",
          appointmentId: "appt-1", // duplicate should be ignored
          clientName: "Ana",
          serviceNames: ["Corte"],
          appointmentStatus: "COMPLETED",
          paymentStatus: "PAID",
          paymentMethod: "PIX",
          amount: 100,
          startsAt: "2026-12-21T01:00:00.000Z",
        },
        {
          id: "item-3",
          appointmentId: "appt-2",
          clientName: "Bia",
          serviceNames: ["Escova"],
          appointmentStatus: "COMPLETED",
          paymentStatus: "PAID",
          paymentMethod: "CREDIT_CARD",
          amount: 80,
          startsAt: "2026-12-20T15:00:00.000Z",
        },
        {
          id: "item-4",
          appointmentId: "appt-3",
          clientName: "Carla",
          serviceNames: ["Manicure"],
          appointmentStatus: "CANCELED",
          paymentStatus: "PENDING",
          paymentMethod: null,
          amount: 50,
          startsAt: "2026-12-20T16:00:00.000Z",
        },
      ],
    },
  ]);

  assert.equal(transactions.length, 2);
  assert.equal(transactions[0]?.businessDate, "2026-12-20");

  const byDate = filterFinancialTransactions(transactions, {
    startDate: "2026-12-20",
    endDate: "2026-12-20",
  });
  assert.equal(byDate.length, 2);

  const byPix = filterFinancialTransactions(transactions, {
    paymentMethod: "PIX",
  });
  assert.equal(byPix.length, 1);
  assert.equal(byPix[0]?.amount, 100);
});
