import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanupExpiredInvites,
  type InviteCleanupDb,
} from "../lib/invite-cleanup";

interface FakeInvite {
  id: string;
  businessId: string;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  expiresAt: Date;
}

function createFakeInviteDb(initial: FakeInvite[]): {
  db: InviteCleanupDb;
  rows: FakeInvite[];
} {
  const rows = initial.map((r) => ({ ...r }));

  const db: InviteCleanupDb = {
    memberInvite: {
      async deleteMany({ where }) {
        let count = 0;
        for (let i = rows.length - 1; i >= 0; i--) {
          const row = rows[i];
          const matchesAccepted = where.acceptedAt === null ? row.acceptedAt === null : true;
          const matchesExpired = row.expiresAt.getTime() < where.expiresAt.lt.getTime();
          const matchesBusiness =
            where.businessId === undefined || row.businessId === where.businessId;

          if (matchesAccepted && matchesExpired && matchesBusiness) {
            rows.splice(i, 1);
            count++;
          }
        }
        return { count };
      },
    },
  };

  return { db, rows };
}

test("cleanupExpiredInvites removes expired unaccepted invites and preserves accepted and pending ones", async () => {
  const now = new Date("2026-12-29T12:00:00.000Z");
  const { db, rows } = createFakeInviteDb([
    {
      id: "expired-pending",
      businessId: "biz-1",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-28T12:00:00.000Z"),
    },
    {
      id: "expired-revoked",
      businessId: "biz-1",
      acceptedAt: null,
      revokedAt: new Date("2026-12-27T12:00:00.000Z"),
      expiresAt: new Date("2026-12-28T12:00:00.000Z"),
    },
    {
      id: "expired-accepted",
      businessId: "biz-1",
      acceptedAt: new Date("2026-12-20T12:00:00.000Z"),
      revokedAt: null,
      expiresAt: new Date("2026-12-25T12:00:00.000Z"),
    },
    {
      id: "valid-pending",
      businessId: "biz-1",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-30T12:00:00.000Z"),
    },
  ]);

  const result = await cleanupExpiredInvites({ now, db });

  assert.equal(result.deletedCount, 2);
  assert.equal(result.cleanedAt, now.toISOString());
  assert.deepEqual(
    rows.map((r) => r.id).sort(),
    ["expired-accepted", "valid-pending"],
  );
});

test("cleanupExpiredInvites isolates deletions by businessId", async () => {
  const now = new Date("2026-12-29T12:00:00.000Z");
  const { db, rows } = createFakeInviteDb([
    {
      id: "biz-a-expired",
      businessId: "biz-a",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-28T12:00:00.000Z"),
    },
    {
      id: "biz-b-expired",
      businessId: "biz-b",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-28T12:00:00.000Z"),
    },
  ]);

  const result = await cleanupExpiredInvites({ now, businessId: "biz-a", db });

  assert.equal(result.deletedCount, 1);
  assert.deepEqual(
    rows.map((r) => r.id),
    ["biz-b-expired"],
  );
});

test("cleanupExpiredInvites handles concurrent runs without double deletion", async () => {
  const now = new Date("2026-12-29T12:00:00.000Z");
  const { db, rows } = createFakeInviteDb([
    {
      id: "exp-1",
      businessId: "biz-1",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-20T12:00:00.000Z"),
    },
    {
      id: "exp-2",
      businessId: "biz-2",
      acceptedAt: null,
      revokedAt: null,
      expiresAt: new Date("2026-12-21T12:00:00.000Z"),
    },
    {
      id: "accepted-1",
      businessId: "biz-1",
      acceptedAt: new Date("2026-12-19T12:00:00.000Z"),
      revokedAt: null,
      expiresAt: new Date("2026-12-20T12:00:00.000Z"),
    },
  ]);

  const [run1, run2] = await Promise.all([
    cleanupExpiredInvites({ now, db }),
    cleanupExpiredInvites({ now, db }),
  ]);

  assert.equal(run1.deletedCount + run2.deletedCount, 2);
  assert.deepEqual(
    rows.map((r) => r.id),
    ["accepted-1"],
  );
});
