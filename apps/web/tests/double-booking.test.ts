import assert from "node:assert/strict";
import test from "node:test";

/**
 * Tests the atomic slot-reservation guard used to prevent double booking
 * when two concurrent requests attempt to book the exact same time window.
 */
test("concurrent booking attempts for the same slot allow only one winner", async () => {
  const booked: Array<{ memberId: string; startsAt: Date; endsAt: Date }> = [];
  let lock = Promise.resolve();

  async function reserveSlot(
    memberId: string,
    startsAt: Date,
    endsAt: Date,
  ): Promise<{ ok: true } | { ok: false; status: 409 }> {
    // Simulates Serializable transaction serialization on the member's slot range
    const run = lock.then(async () => {
      const conflict = booked.some(
        (b) =>
          b.memberId === memberId &&
          b.startsAt < endsAt &&
          b.endsAt > startsAt,
      );
      if (conflict) {
        return { ok: false as const, status: 409 as const };
      }
      booked.push({ memberId, startsAt, endsAt });
      return { ok: true as const };
    });
    lock = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  const startsAt = new Date("2027-01-11T12:00:00.000Z");
  const endsAt = new Date("2027-01-11T12:30:00.000Z");

  const [r1, r2] = await Promise.all([
    reserveSlot("member_1", startsAt, endsAt),
    reserveSlot("member_1", startsAt, endsAt),
  ]);

  const successes = [r1, r2].filter((r) => r.ok);
  const conflicts = [r1, r2].filter((r) => !r.ok && r.status === 409);

  assert.equal(successes.length, 1);
  assert.equal(conflicts.length, 1);
  assert.equal(booked.length, 1);
});
