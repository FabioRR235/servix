import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Raw Prisma client. Only use directly in auth, registration, public slug lookup,
 * or via `scopedDb(businessId)`.
 */
export const rawDb =
  globalForPrisma.prisma ??
  new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = rawDb;
}

const TENANT_MODELS = new Set([
  "BusinessMember",
  "MemberInvite",
  "Service",
  "MemberService",
  "Client",
  "Appointment",
  "AppointmentService",
  "ScheduleConfig",
  "Break",
  "BlockedDate",
  "CashClosing",
  "Review",
]);

function withBusinessWhere(
  where: Record<string, unknown> | undefined,
  businessId: string,
): Record<string, unknown> {
  return { ...(where ?? {}), businessId };
}

/**
 * Returns a Prisma client extension that automatically scopes all queries and writes
 * on tenant-owned models to the given `businessId`.
 */
export function scopedDb(businessId: string, client: PrismaClient = rawDb) {
  if (!businessId) {
    throw new Error("scopedDb requires a non-empty businessId");
  }

  return client.$extends({
    name: "tenant-scope",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!model || !TENANT_MODELS.has(model)) {
            return query(args);
          }

          const typedArgs = (args ?? {}) as Record<string, unknown>;
          const runQuery = query as (a: unknown) => Promise<unknown>;

          switch (operation) {
            case "findUnique": {
              // Rewrite findUnique -> findFirst so businessId is enforced even on id-only lookups
              const delegate = (client as unknown as Record<string, Record<string, (a: unknown) => Promise<unknown>>>)[
                model.charAt(0).toLowerCase() + model.slice(1)
              ];
              return delegate.findFirst({
                ...typedArgs,
                where: withBusinessWhere(
                  typedArgs.where as Record<string, unknown> | undefined,
                  businessId,
                ),
              });
            }
            case "findUniqueOrThrow": {
              const delegate = (client as unknown as Record<string, Record<string, (a: unknown) => Promise<unknown>>>)[
                model.charAt(0).toLowerCase() + model.slice(1)
              ];
              return delegate.findFirstOrThrow({
                ...typedArgs,
                where: withBusinessWhere(
                  typedArgs.where as Record<string, unknown> | undefined,
                  businessId,
                ),
              });
            }
            case "findFirst":
            case "findFirstOrThrow":
            case "findMany":
            case "count":
            case "aggregate":
            case "groupBy":
            case "updateMany":
            case "deleteMany": {
              return runQuery({
                ...typedArgs,
                where: withBusinessWhere(
                  typedArgs.where as Record<string, unknown> | undefined,
                  businessId,
                ),
              });
            }
            case "update":
            case "delete": {
              return runQuery({
                ...typedArgs,
                where: withBusinessWhere(
                  typedArgs.where as Record<string, unknown> | undefined,
                  businessId,
                ),
              });
            }
            case "create": {
              const data = (typedArgs.data ?? {}) as Record<string, unknown>;
              return runQuery({
                ...typedArgs,
                data: { ...data, businessId },
              });
            }
            case "createMany": {
              const rawData = typedArgs.data;
              const data = Array.isArray(rawData)
                ? rawData.map((item) => ({
                    ...(item as Record<string, unknown>),
                    businessId,
                  }))
                : { ...(rawData as Record<string, unknown>), businessId };
              return runQuery({
                ...typedArgs,
                data,
              });
            }
            case "upsert": {
              const createData = (typedArgs.create ?? {}) as Record<string, unknown>;
              return runQuery({
                ...typedArgs,
                where: withBusinessWhere(
                  typedArgs.where as Record<string, unknown> | undefined,
                  businessId,
                ),
                create: { ...createData, businessId },
              });
            }
            default:
              return runQuery(args);
          }
        },
      },
    },
  });
}

export type ScopedDb = ReturnType<typeof scopedDb>;
