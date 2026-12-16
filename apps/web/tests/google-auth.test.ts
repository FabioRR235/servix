import assert from "node:assert/strict";
import test from "node:test";
import { resolveGoogleTeamUser } from "../lib/google-auth";

test("rejects Google login when email_verified is false", async () => {
  const result = await resolveGoogleTeamUser({
    email: "staff@example.com",
    emailVerified: false,
    providerAccountId: "google-sub-123",
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.reason, "EMAIL_NOT_VERIFIED");
  }
});

test("rejects Google login when email is missing", async () => {
  const result = await resolveGoogleTeamUser({
    email: null,
    emailVerified: true,
    providerAccountId: "google-sub-456",
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.reason, "EMAIL_NOT_VERIFIED");
  }
});
