import assert from "node:assert/strict";
import test from "node:test";
import { getEntitlements } from "../lib/entitlements";

const baseBiz = {
  id: "biz_1",
  isActive: true,
  plan: "TRIAL",
  planId: null,
  subscriptionStatus: "TRIAL",
  trialEndsAt: new Date("2026-12-20T00:00:00.000Z"),
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
};

test("TRIAL active grants full trial capabilities", () => {
  const ent = getEntitlements(baseBiz, null, new Date("2026-12-10T00:00:00.000Z"));
  assert.equal(ent.effectiveTier, "TRIAL");
  assert.equal(ent.allowTeam, true);
  assert.equal(ent.allowFinancial, true);
  assert.equal(ent.allowCustomTheme, true);
  assert.equal(ent.canAcceptPublicBookings, true);
});

test("expired TRIAL automatically falls back to FREE limits", () => {
  const ent = getEntitlements(baseBiz, null, new Date("2026-12-25T00:00:00.000Z"));
  assert.equal(ent.effectiveTier, "FREE");
  assert.equal(ent.allowTeam, false);
  assert.equal(ent.allowFinancial, false);
  assert.equal(ent.allowCustomTheme, false);
  assert.equal(ent.maxProfessionals, 1);
  assert.equal(ent.maxMonthlyAppointments, 30);
});

test("SUSPENDED business blocks admin writes and public bookings", () => {
  const ent = getEntitlements({ ...baseBiz, subscriptionStatus: "SUSPENDED" });
  assert.equal(ent.effectiveTier, "SUSPENDED");
  assert.equal(ent.canWriteAdmin, false);
  assert.equal(ent.canAcceptPublicBookings, false);
});

test("CANCELED business keeps PAID limits until currentPeriodEnd, then FREE", () => {
  const canceled = {
    ...baseBiz,
    plan: "PRO",
    subscriptionStatus: "CANCELED",
    currentPeriodEnd: new Date("2026-12-20T00:00:00.000Z"),
  };

  const beforeEnd = getEntitlements(canceled, null, new Date("2026-12-15T00:00:00.000Z"));
  assert.equal(beforeEnd.effectiveTier, "PAID");
  assert.equal(beforeEnd.allowFinancial, true);

  const afterEnd = getEntitlements(canceled, null, new Date("2026-12-21T00:00:00.000Z"));
  assert.equal(afterEnd.effectiveTier, "FREE");
  assert.equal(afterEnd.allowFinancial, false);
});
