import assert from "node:assert/strict";
import test from "node:test";
import { withSerializableRetry } from "../lib/db";

test("withSerializableRetry retries P2034 up to max tries and succeeds", async () => {
  let attempts = 0;
  const result = await withSerializableRetry(async () => {
    attempts += 1;
    if (attempts < 3) {
      const err = new Error("Serialization failure") as Error & { code?: string };
      err.code = "P2034";
      throw err;
    }
    return "ok";
  }, 3);

  assert.equal(result, "ok");
  assert.equal(attempts, 3);
});

test("withSerializableRetry stops after exhausting tries on P2034", async () => {
  let attempts = 0;
  await assert.rejects(
    () =>
      withSerializableRetry(async () => {
        attempts += 1;
        const err = new Error("Serialization failure") as Error & { code?: string };
        err.code = "P2034";
        throw err;
      }, 2),
    /Serialization failure/,
  );
  assert.equal(attempts, 2);
});

test("postgres exclusion constraint rejects overlapping active appointments", async (t) => {
  if (!process.env.RUN_PG_INTEGRATION_TESTS) {
    t.skip("Defina RUN_PG_INTEGRATION_TESTS=1 com Postgres ativo para rodar o teste de concorrência real.");
    return;
  }

  const { rawDb } = await import("../lib/db");
  const slug = `test-conc-${Date.now()}`;

  const user = await rawDb.user.create({
    data: {
      name: "Test Prof",
      email: `${slug}@example.com`,
      passwordHash: "hash",
    },
  });
  const business = await rawDb.business.create({
    data: { name: "Test Biz", slug },
  });
  const member = await rawDb.businessMember.create({
    data: { userId: user.id, businessId: business.id, role: "ADMIN" },
  });
  const client = await rawDb.client.create({
    data: { businessId: business.id, name: "Client", phone: "11999999999" },
  });

  const startsAt = new Date("2028-05-10T14:00:00.000Z");
  const endsAt = new Date("2028-05-10T14:30:00.000Z");

  try {
    const results = await Promise.allSettled([
      rawDb.appointment.create({
        data: {
          businessId: business.id,
          clientId: client.id,
          memberId: member.id,
          startsAt,
          endsAt,
          status: "CONFIRMED",
        },
      }),
      rawDb.appointment.create({
        data: {
          businessId: business.id,
          clientId: client.id,
          memberId: member.id,
          startsAt,
          endsAt,
          status: "CONFIRMED",
        },
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
  } finally {
    await rawDb.business.delete({ where: { id: business.id } });
    await rawDb.user.delete({ where: { id: user.id } });
  }
});
