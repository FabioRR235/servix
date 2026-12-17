
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Raw Prisma client.
 * Only use directly in auth, registration, public slug lookup,
 * or via scopedDb(businessId).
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
  "EmailOutbox",
]);

const GLOBAL_MODELS = new Set([
  "User",
  "Business",
  "Plan",
  "AuditLog",
  "BillingEvent",
]);

/**
 * Adds tenant isolation without discarding the original filters.
 */
function withBusinessWhere(
  where: Record<string, unknown> | undefined,
  businessId: string,
): Record<string, unknown> {
  if (!where || Object.keys(where).length === 0) {
    return { businessId };
  }

  if (where.businessId === undefined) {
    return {
      ...where,
      businessId,
    };
  }

  return {
    AND: [
      where,
      { businessId },
    ],
  };
}

/**
 * Adds tenant isolation to Prisma WhereUniqueInput operations (update/delete/upsert)
 * while preserving top-level unique fields (id, reviewToken, compound keys, etc.).
 */
function withBusinessUniqueWhere(
  where: Record<string, unknown> | undefined,
  businessId: string,
): Record<string, unknown> {
  if (!where) {
    return { businessId };
  }

  if (where.businessId === undefined) {
    return {
      ...where,
      businessId,
    };
  }

  const existingAnd = Array.isArray(where.AND)
    ? where.AND
    : where.AND
      ? [where.AND]
      : [];

  return {
    ...where,
    AND: [...existingAnd, { businessId }],
  };
}

/**
 * Converts Prisma compound unique filters into scalar filters
 * before executing findFirst/findFirstOrThrow.
 *
 * Example:
 * { businessId_phone: { businessId, phone } }
 *
 * Becomes:
 * { businessId, phone }
 */
function normalizeUniqueWhere(
  where: Record<string, unknown> | undefined,
  businessId: string,
): Record<string, unknown> {
  if (!where) {
    return { businessId };
  }

  const normalized = { ...where };

  // Client: @@unique([businessId, phone])
  if (
    normalized.businessId_phone &&
    typeof normalized.businessId_phone === "object"
  ) {
    const composite = normalized.businessId_phone as Record<
      string,
      unknown
    >;

    delete normalized.businessId_phone;

    return {
      ...normalized,
      ...composite,
      businessId,
    };
  }

  return {
    ...normalized,
    businessId,
  };
}

function getModelDelegate(client: unknown, model: string) {
  const prop = model.charAt(0).toLowerCase() + model.slice(1);

  return (
    client as Record<
      string,
      Record<string, (a: unknown) => Promise<unknown>>
    >
  )[prop];
}

function executeScopedOperation(params: {
  client: unknown;
  businessId: string;
  model: string;
  operation: string;
  args: unknown;
  query: (a: unknown) => Promise<unknown>;
}) {
  const {
    client,
    businessId,
    model,
    operation,
    args,
    query,
  } = params;

  if (!model) {
    throw new Error("scopedDb: operação sem model não permitida");
  }

  if (GLOBAL_MODELS.has(model)) {
    return query(args);
  }

  if (!TENANT_MODELS.has(model)) {
    throw new Error(
      `scopedDb: model "${model}" não está classificado em TENANT_MODELS nem GLOBAL_MODELS (fail-closed)`,
    );
  }

  const typedArgs = (args ?? {}) as Record<string, unknown>;

  switch (operation) {
    case "findUnique": {
      const delegate = getModelDelegate(client, model);

      return delegate.findFirst({
        ...typedArgs,
        where: normalizeUniqueWhere(
          typedArgs.where as Record<string, unknown> | undefined,
          businessId,
        ),
      });
    }

    case "findUniqueOrThrow": {
      const delegate = getModelDelegate(client, model);

      return delegate.findFirstOrThrow({
        ...typedArgs,
        where: normalizeUniqueWhere(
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
      return query({
        ...typedArgs,
        where: withBusinessWhere(
          typedArgs.where as Record<string, unknown> | undefined,
          businessId,
        ),
      });
    }

    case "update":
    case "delete": {
      return query({
        ...typedArgs,
        where: withBusinessUniqueWhere(
          typedArgs.where as Record<string, unknown> | undefined,
          businessId,
        ),
      });
    }

    case "create": {
      const data = (typedArgs.data ?? {}) as Record<string, unknown>;

      return query({
        ...typedArgs,
        data: {
          ...data,
          businessId,
        },
      });
    }

    case "createMany": {
      const rawData = typedArgs.data;

      const data = Array.isArray(rawData)
        ? rawData.map((item) => ({
          ...(item as Record<string, unknown>),
          businessId,
        }))
        : {
          ...(rawData as Record<string, unknown>),
          businessId,
        };

      return query({
        ...typedArgs,
        data,
      });
    }

    case "upsert": {
      const createData = (typedArgs.create ?? {}) as Record<
        string,
        unknown
      >;

      return query({
        ...typedArgs,
        where: withBusinessUniqueWhere(
          typedArgs.where as Record<string, unknown> | undefined,
          businessId,
        ),
        create: {
          ...createData,
          businessId,
        },
      });
    }

    default:
      return query(args);
  }
}

function createTxScopedProxy(
  businessId: string,
  tx: unknown,
) {
  return new Proxy(tx as object, {
    get(target, prop) {
      const value = Reflect.get(target, prop);

      if (
        typeof prop !== "string" ||
        prop.startsWith("$") ||
        !value ||
        typeof value !== "object"
      ) {
        return value;
      }

      const modelName =
        prop.charAt(0).toUpperCase() + prop.slice(1);

      return new Proxy(value as object, {
        get(delegateTarget, opProp) {
          const opFn = Reflect.get(delegateTarget, opProp);

          if (
            typeof prop !== "string" ||
            typeof opProp !== "string" ||
            typeof opFn !== "function"
          ) {
            return opFn;
          }

          return (args: unknown) =>
            executeScopedOperation({
              client: tx,
              businessId,
              model: modelName,
              operation: opProp,
              args,
              query: (a) =>
                (
                  opFn as (
                    arg: unknown,
                  ) => Promise<unknown>
                ).call(delegateTarget, a),
            });
        },
      });
    },
  });
}

/**
 * Returns a Prisma client extension (or transaction proxy)
 * that automatically scopes tenant-owned models.
 */
export function scopedDb(
  businessId: string,
  client: PrismaClient = rawDb,
) {
  if (!businessId) {
    throw new Error(
      "scopedDb requires a non-empty businessId",
    );
  }

  if (
    typeof (client as { $extends?: unknown }).$extends !==
    "function"
  ) {
    return createTxScopedProxy(
      businessId,
      client,
    ) as PrismaClient;
  }

  return client.$extends({
    name: "tenant-scope",
    query: {
      $allModels: {
        async $allOperations({
          model,
          operation,
          args,
          query,
        }) {
          return executeScopedOperation({
            client,
            businessId,
            model,
            operation,
            args,
            query: query as (
              a: unknown,
            ) => Promise<unknown>,
          });
        },
      },
    },
  });
}

export type ScopedDb = ReturnType<typeof scopedDb>;

/**
 * Retries a Prisma Serializable transaction when Postgres
 * aborts with P2034 (serialization failure / write conflict).
 */
export async function withSerializableRetry<T>(
  fn: () => Promise<T>,
  tries = 3,
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (error: unknown) {
      const code =
        typeof error === "object" &&
          error !== null &&
          "code" in error
          ? (error as { code?: string }).code
          : undefined;

      if (code === "P2034" && i < tries - 1) {
        continue;
      }

      throw error;
    }
  }
}
