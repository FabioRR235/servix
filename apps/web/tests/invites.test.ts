import assert from "node:assert/strict";
import test from "node:test";
import { buildPublicBookingUrl } from "../lib/public-links";
import { deriveInviteStatus } from "../lib/invite-status";

test("buildPublicBookingUrl uses APP_URL with AUTH_URL fallback", () => {
  const prevApp = process.env.APP_URL;
  const prevAuth = process.env.AUTH_URL;

  try {
    process.env.APP_URL = "https://servix.app/";
    process.env.AUTH_URL = "https://auth.servix.app";
    assert.equal(buildPublicBookingUrl("studio-maria"), "https://servix.app/b/studio-maria/login");

    delete process.env.APP_URL;
    assert.equal(buildPublicBookingUrl("/studio-maria"), "https://auth.servix.app/b/studio-maria/login");
  } finally {
    if (prevApp !== undefined) process.env.APP_URL = prevApp;
    else delete process.env.APP_URL;
    if (prevAuth !== undefined) process.env.AUTH_URL = prevAuth;
    else delete process.env.AUTH_URL;
  }
});

test("deriveInviteStatus returns PENDING, ACCEPTED, EXPIRED, and REVOKED", () => {
  const now = new Date("2026-12-16T12:00:00.000Z");

  assert.equal(
    deriveInviteStatus(
      {
        acceptedAt: new Date("2026-12-15T10:00:00.000Z"),
        revokedAt: null,
        expiresAt: new Date("2026-12-20T10:00:00.000Z"),
      },
      now,
    ),
    "ACCEPTED",
  );

  assert.equal(
    deriveInviteStatus(
      {
        acceptedAt: null,
        revokedAt: new Date("2026-12-15T10:00:00.000Z"),
        expiresAt: new Date("2026-12-20T10:00:00.000Z"),
      },
      now,
    ),
    "REVOKED",
  );

  assert.equal(
    deriveInviteStatus(
      {
        acceptedAt: null,
        revokedAt: null,
        expiresAt: new Date("2026-12-15T10:00:00.000Z"),
      },
      now,
    ),
    "EXPIRED",
  );

  assert.equal(
    deriveInviteStatus(
      {
        acceptedAt: null,
        revokedAt: null,
        expiresAt: new Date("2026-12-20T10:00:00.000Z"),
      },
      now,
    ),
    "PENDING",
  );
});
