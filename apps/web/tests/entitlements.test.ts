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

const proLimits = {
  maxProfessionals: 3,
  maxMonthlyAppointments: 500,
  allowTeam: false,
  allowFinancial: true,
  allowCustomTheme: true,
};

const teamLimits = {
  maxProfessionals: 15,
  maxMonthlyAppointments: 3000,
  allowTeam: true,
  allowFinancial: true,
  allowCustomTheme: true,
};

test("TRIAL active grants full trial capabilities without artificial limits", () => {
  const ent = getEntitlements(baseBiz, null, new Date("2026-12-10T00:00:00.000Z"));
  assert.equal(ent.effectiveTier, "TRIAL");
  assert.equal(ent.allowTeam, true);
  assert.equal(ent.allowFinancial, true);
  assert.equal(ent.allowCustomTheme, true);
  assert.equal(ent.maxProfessionals, Number.MAX_SAFE_INTEGER);
  assert.equal(ent.maxMonthlyAppointments, Number.MAX_SAFE_INTEGER);
  assert.equal(ent.canWriteAdmin, true);
  assert.equal(ent.canAcceptPublicBookings, true);
});

test("expired TRIAL is SUSPENDED with no FREE fallback", () => {
  const ent = getEntitlements(baseBiz, null, new Date("2026-12-25T00:00:00.000Z"));
  assert.equal(ent.effectiveTier, "SUSPENDED");
  assert.equal(ent.allowTeam, false);
  assert.equal(ent.allowFinancial, false);
  assert.equal(ent.allowCustomTheme, false);
  assert.equal(ent.maxProfessionals, 0);
  assert.equal(ent.maxMonthlyAppointments, 0);
  assert.equal(ent.canWriteAdmin, false);
  assert.equal(ent.canAcceptPublicBookings, false);
});

test("SUSPENDED business blocks admin writes and public bookings", () => {
  const ent = getEntitlements({ ...baseBiz, subscriptionStatus: "SUSPENDED" });
  assert.equal(ent.effectiveTier, "SUSPENDED");
  assert.equal(ent.canWriteAdmin, false);
  assert.equal(ent.canAcceptPublicBookings, false);
});

test("CANCELED business keeps PAID limits until currentPeriodEnd, then SUSPENDED", () => {
  const canceled = {
    ...baseBiz,
    plan: "PRO",
    planId: "plan_pro",
    subscriptionStatus: "CANCELED",
    currentPeriodEnd: new Date("2026-12-20T00:00:00.000Z"),
  };

  const beforeEnd = getEntitlements(
    canceled,
    proLimits,
    new Date("2026-12-15T00:00:00.000Z"),
  );
  assert.equal(beforeEnd.effectiveTier, "PAID");
  assert.equal(beforeEnd.allowFinancial, true);
  assert.equal(beforeEnd.maxProfessionals, 3);
  assert.equal(beforeEnd.maxMonthlyAppointments, 500);
  assert.equal(beforeEnd.allowTeam, false);
  assert.equal(beforeEnd.allowCustomTheme, true);

  const afterEnd = getEntitlements(
    canceled,
    proLimits,
    new Date("2026-12-21T00:00:00.000Z"),
  );
  assert.equal(afterEnd.effectiveTier, "SUSPENDED");
  assert.equal(afterEnd.allowFinancial, false);
  assert.equal(afterEnd.maxProfessionals, 0);
  assert.equal(afterEnd.maxMonthlyAppointments, 0);
  assert.equal(afterEnd.canWriteAdmin, false);
  assert.equal(afterEnd.canAcceptPublicBookings, false);
});

test("legacy FREE subscription status is SUSPENDED", () => {
  const legacyFree = {
    ...baseBiz,
    plan: "FREE",
    planId: null,
    subscriptionStatus: "FREE",
    trialEndsAt: null,
  };
  const ent = getEntitlements(legacyFree);
  assert.equal(ent.effectiveTier, "SUSPENDED");
  assert.equal(ent.canWriteAdmin, false);
  assert.equal(ent.canAcceptPublicBookings, false);
});

test("stale plan=FREE does not override ACTIVE paid subscription with planId", () => {
  const paidWithStaleFree = {
    ...baseBiz,
    plan: "FREE",
    planId: "plan_team",
    subscriptionStatus: "ACTIVE",
    currentPeriodEnd: new Date("2027-01-20T00:00:00.000Z"),
  };

  const ent = getEntitlements(
    paidWithStaleFree,
    teamLimits,
    new Date("2026-12-25T00:00:00.000Z"),
  );
  assert.equal(ent.effectiveTier, "PAID");
  assert.equal(ent.maxProfessionals, 15);
  assert.equal(ent.maxMonthlyAppointments, 3000);
  assert.equal(ent.allowTeam, true);
  assert.equal(ent.allowFinancial, true);
  assert.equal(ent.allowCustomTheme, true);
});

test("PAST_DUE keeps paid plan limits while awaiting payment retry", () => {
  const pastDue = {
    ...baseBiz,
    plan: "PRO",
    planId: "plan_pro",
    subscriptionStatus: "PAST_DUE",
    currentPeriodEnd: new Date("2026-12-20T00:00:00.000Z"),
  };

  const ent = getEntitlements(pastDue, proLimits, new Date("2026-12-22T00:00:00.000Z"));
  assert.equal(ent.effectiveTier, "PAST_DUE");
  assert.equal(ent.maxProfessionals, 3);
  assert.equal(ent.maxMonthlyAppointments, 500);
  assert.equal(ent.allowTeam, false);
  assert.equal(ent.allowFinancial, true);
  assert.equal(ent.allowCustomTheme, true);
});

test("Pro -> Team and Team -> Pro respect Plan.limits strictly", () => {
  const proBiz = {
    ...baseBiz,
    plan: "PRO",
    planId: "plan_pro",
    subscriptionStatus: "ACTIVE",
  };
  const teamBiz = {
    ...baseBiz,
    plan: "TEAM",
    planId: "plan_team",
    subscriptionStatus: "ACTIVE",
  };

  const proEnt = getEntitlements(proBiz, proLimits);
  assert.equal(proEnt.maxProfessionals, 3);
  assert.equal(proEnt.maxMonthlyAppointments, 500);
  assert.equal(proEnt.allowTeam, false);

  const teamEnt = getEntitlements(teamBiz, teamLimits);
  assert.equal(teamEnt.maxProfessionals, 15);
  assert.equal(teamEnt.maxMonthlyAppointments, 3000);
  assert.equal(teamEnt.allowTeam, true);
});
