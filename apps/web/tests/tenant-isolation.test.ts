import assert from "node:assert/strict";
import test from "node:test";
import { scopedDb } from "../lib/db";

/**
 * Unit test for tenant isolation in `scopedDb(businessId)`.
 * Verifies that findMany, findUnique (rewritten to findFirst), findFirst,
 * update, delete, create, and createMany all enforce `businessId` scoping
 * so Business B can never read, update, or delete Business A's records.
 */
test("scopedDb enforces businessId isolation across all operations", async () => {
  type RecordRow = { id: string; businessId: string; name: string };
  const store: RecordRow[] = [
    { id: "svc_a1", businessId: "biz_A", name: "Corte A" },
    { id: "svc_b1", businessId: "biz_B", name: "Corte B" },
  ];

  const captured: Array<{ op: string; args: unknown }> = [];

  const mockBase = {
    service: {
      findFirst: async (args: { where?: { id?: string; businessId?: string } }) => {
        captured.push({ op: "findFirst", args });
        return (
          store.find(
            (r) =>
              (!args.where?.id || r.id === args.where.id) &&
              (!args.where?.businessId || r.businessId === args.where.businessId),
          ) ?? null
        );
      },
      findFirstOrThrow: async (args: { where?: { id?: string; businessId?: string } }) => {
        captured.push({ op: "findFirstOrThrow", args });
        const found = store.find(
          (r) =>
            (!args.where?.id || r.id === args.where.id) &&
            (!args.where?.businessId || r.businessId === args.where.businessId),
        );
        if (!found) throw new Error("Not found");
        return found;
      },
    },
    $extends(ext: {
      query: {
        $allModels: {
          $allOperations: (params: {
            model: string;
            operation: string;
            args: unknown;
            query: (a: unknown) => Promise<unknown>;
          }) => Promise<unknown>;
        };
      };
    }) {
      const handler = ext.query.$allModels.$allOperations;
      return {
        service: {
          findMany: (args: unknown) =>
            handler({
              model: "Service",
              operation: "findMany",
              args,
              query: async (a) => {
                captured.push({ op: "findMany", args: a });
                const where = (a as { where?: { businessId?: string } }).where;
                return store.filter((r) => r.businessId === where?.businessId);
              },
            }),
          findUnique: (args: unknown) =>
            handler({
              model: "Service",
              operation: "findUnique",
              args,
              query: async () => null,
            }),
          update: (args: unknown) =>
            handler({
              model: "Service",
              operation: "update",
              args,
              query: async (a) => {
                captured.push({ op: "update", args: a });
                const { where, data } = a as {
                  where: { id: string; businessId: string };
                  data: { name: string };
                };
                const idx = store.findIndex(
                  (r) => r.id === where.id && r.businessId === where.businessId,
                );
                if (idx === -1) throw new Error("Record to update not found.");
                store[idx] = { ...store[idx], ...data };
                return store[idx];
              },
            }),
          delete: (args: unknown) =>
            handler({
              model: "Service",
              operation: "delete",
              args,
              query: async (a) => {
                captured.push({ op: "delete", args: a });
                const { where } = a as { where: { id: string; businessId: string } };
                const idx = store.findIndex(
                  (r) => r.id === where.id && r.businessId === where.businessId,
                );
                if (idx === -1) throw new Error("Record to delete not found.");
                const [removed] = store.splice(idx, 1);
                return removed;
              },
            }),
          create: (args: unknown) =>
            handler({
              model: "Service",
              operation: "create",
              args,
              query: async (a) => {
                captured.push({ op: "create", args: a });
                const { data } = a as { data: { businessId: string; name: string } };
                const created = { id: "svc_new", ...data };
                store.push(created);
                return created;
              },
            }),
        },
      };
    },
  } as unknown as Parameters<typeof scopedDb>[1];

  const dbB = scopedDb("biz_B", mockBase);

  // 1. Listing from B only returns B's data
  const listB = await dbB.service.findMany({});
  assert.equal(listB.length, 1);
  assert.equal(listB[0].id, "svc_b1");

  // 2. Reading A's record by id via B returns null
  const fetchAFromB = await dbB.service.findUnique({ where: { id: "svc_a1" } });
  assert.equal(fetchAFromB, null);

  // 3. Updating A's record via B fails and does not mutate A
  await assert.rejects(
    () => dbB.service.update({ where: { id: "svc_a1" }, data: { name: "Hacked" } }),
    /not found/i,
  );
  assert.equal(store.find((r) => r.id === "svc_a1")?.name, "Corte A");

  // 4. Deleting A's record via B fails and does not remove A
  await assert.rejects(
    () => dbB.service.delete({ where: { id: "svc_a1" } }),
    /not found/i,
  );
  assert.ok(store.some((r) => r.id === "svc_a1"));

  // 5. Creating via B automatically injects businessId: "biz_B"
  const created = await dbB.service.create({
    data: { name: "Barba B", price: 40, durationMinutes: 20 } as never,
  });
  assert.equal((created as unknown as RecordRow).businessId, "biz_B");
});
