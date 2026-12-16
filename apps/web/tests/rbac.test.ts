import assert from "node:assert/strict";
import test from "node:test";
import { can } from "../lib/rbac";

test("ADMIN has full permissions across all resources", () => {
  assert.equal(can("ADMIN", "read", "team"), true);
  assert.equal(can("ADMIN", "create", "team"), true);
  assert.equal(can("ADMIN", "update", "settings"), true);
  assert.equal(can("ADMIN", "read", "financialSummary"), true);
  assert.equal(can("ADMIN", "create", "cashClosing"), true);
  assert.equal(can("ADMIN", "delete", "services"), true);
});

test("STAFF can access own agenda, appointments, and receivePayment, but is denied restricted resources", () => {
  assert.equal(can("STAFF", "read", "agenda"), true);
  assert.equal(can("STAFF", "read", "appointments"), true);
  assert.equal(can("STAFF", "update", "appointments"), true);
  assert.equal(can("STAFF", "receivePayment", "appointments"), true);
  assert.equal(can("STAFF", "read", "clients"), true);
  assert.equal(can("STAFF", "read", "schedules"), true);
  assert.equal(can("STAFF", "update", "schedules"), true);

  // Forbidden for STAFF (must return 403 on routes)
  assert.equal(can("STAFF", "read", "services"), false);
  assert.equal(can("STAFF", "create", "services"), false);
  assert.equal(can("STAFF", "update", "services"), false);
  assert.equal(can("STAFF", "delete", "services"), false);
  assert.equal(can("STAFF", "read", "financialSummary"), false);
  assert.equal(can("STAFF", "create", "cashClosing"), false);
  assert.equal(can("STAFF", "read", "team"), false);
  assert.equal(can("STAFF", "create", "team"), false);
  assert.equal(can("STAFF", "update", "settings"), false);
});
