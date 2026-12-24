import { SessionError } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

export type PlanLimits = {
  maxProfessionals: number;
  maxMonthlyAppointments: number;
  allowTeam: boolean;
  allowFinancial: boolean;
  allowCustomTheme: boolean;
};

export type EffectiveTier = "TRIAL" | "FREE" | "PAID" | "PAST_DUE" | "SUSPENDED";

export type Entitlements = PlanLimits & {
  effectiveTier: EffectiveTier;
  canWriteAdmin: boolean;
  canAcceptPublicBookings: boolean;
};

export type BusinessSubscriptionSnapshot = {
  id: string;
  isActive?: boolean;
  plan: string;
  planId?: string | null;
  subscriptionStatus: string;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

const TRIAL_LIMITS: PlanLimits = {
  maxProfessionals: 5,
  maxMonthlyAppointments: 500,
  allowTeam: true,
  allowFinancial: true,
  allowCustomTheme: true,
};

const FREE_LIMITS: PlanLimits = {
  maxProfessionals: 1,
  maxMonthlyAppointments: 30,
  allowTeam: false,
  allowFinancial: false,
  allowCustomTheme: false,
};

const DEFAULT_PAID_LIMITS: PlanLimits = {
  maxProfessionals: 10,
  maxMonthlyAppointments: 2000,
  allowTeam: true,
  allowFinancial: true,
  allowCustomTheme: true,
};

export function parsePlanLimits(raw: unknown): PlanLimits {
  if (!raw || typeof raw !== "object") return DEFAULT_PAID_LIMITS;
  const obj = raw as Record<string, unknown>;
  return {
    maxProfessionals:
      typeof obj.maxProfessionals === "number" ? obj.maxProfessionals : 10,
    maxMonthlyAppointments:
      typeof obj.maxMonthlyAppointments === "number"
        ? obj.maxMonthlyAppointments
        : 2000,
    allowTeam: typeof obj.allowTeam === "boolean" ? obj.allowTeam : true,
    allowFinancial:
      typeof obj.allowFinancial === "boolean" ? obj.allowFinancial : true,
    allowCustomTheme:
      typeof obj.allowCustomTheme === "boolean" ? obj.allowCustomTheme : true,
  };
}

/**
 * Single source of truth for what a business can do based on subscription state and plan limits.
 */
export function getEntitlements(
  business: BusinessSubscriptionSnapshot,
  planLimits?: Partial<PlanLimits> | null,
  now = new Date(),
): Entitlements {
  if (business.isActive === false || business.subscriptionStatus === "SUSPENDED") {
    return {
      ...FREE_LIMITS,
      maxProfessionals: 0,
      maxMonthlyAppointments: 0,
      effectiveTier: "SUSPENDED",
      canWriteAdmin: false,
      canAcceptPublicBookings: false,
    };
  }

  if (business.subscriptionStatus === "TRIAL") {
    const expired = business.trialEndsAt !== null && business.trialEndsAt <= now;
    if (expired) {
      return {
        ...FREE_LIMITS,
        effectiveTier: "FREE",
        canWriteAdmin: true,
        canAcceptPublicBookings: true,
      };
    }
    return {
      ...TRIAL_LIMITS,
      effectiveTier: "TRIAL",
      canWriteAdmin: true,
      canAcceptPublicBookings: true,
    };
  }

  if (business.subscriptionStatus === "FREE") {
    return {
      ...FREE_LIMITS,
      effectiveTier: "FREE",
      canWriteAdmin: true,
      canAcceptPublicBookings: true,
    };
  }

  // Only fall back to FREE via legacy `business.plan` string if there is no valid paid planId/status.
  const hasPaidSubscriptionState =
    business.subscriptionStatus === "ACTIVE" ||
    business.subscriptionStatus === "PAST_DUE" ||
    (business.subscriptionStatus === "CANCELED" &&
      business.currentPeriodEnd !== null &&
      business.currentPeriodEnd > now);

  if (business.plan === "FREE" && !business.planId && !hasPaidSubscriptionState) {
    return {
      ...FREE_LIMITS,
      effectiveTier: "FREE",
      canWriteAdmin: true,
      canAcceptPublicBookings: true,
    };
  }

  if (business.subscriptionStatus === "CANCELED") {
    const stillInPaidPeriod =
      business.currentPeriodEnd !== null && business.currentPeriodEnd > now;
    if (!stillInPaidPeriod) {
      return {
        ...FREE_LIMITS,
        effectiveTier: "FREE",
        canWriteAdmin: true,
        canAcceptPublicBookings: true,
      };
    }
  }

  const resolvedLimits: PlanLimits = {
    maxProfessionals:
      planLimits?.maxProfessionals ?? DEFAULT_PAID_LIMITS.maxProfessionals,
    maxMonthlyAppointments:
      planLimits?.maxMonthlyAppointments ??
      DEFAULT_PAID_LIMITS.maxMonthlyAppointments,
    allowTeam: planLimits?.allowTeam ?? DEFAULT_PAID_LIMITS.allowTeam,
    allowFinancial:
      planLimits?.allowFinancial ?? DEFAULT_PAID_LIMITS.allowFinancial,
    allowCustomTheme:
      planLimits?.allowCustomTheme ?? DEFAULT_PAID_LIMITS.allowCustomTheme,
  };

  return {
    ...resolvedLimits,
    effectiveTier:
      business.subscriptionStatus === "PAST_DUE" ? "PAST_DUE" : "PAID",
    canWriteAdmin: true,
    canAcceptPublicBookings: true,
  };
}

export async function loadBusinessEntitlements(
  business: BusinessSubscriptionSnapshot,
): Promise<Entitlements> {
  let limits: Partial<PlanLimits> | null = null;
  if (business.planId) {
    const plan = await rawDb.plan.findUnique({
      where: { id: business.planId },
      select: { limits: true },
    });
    if (plan) {
      limits = parsePlanLimits(plan.limits);
    }
  }
  return getEntitlements(business, limits);
}

export function requireActiveBusiness(
  entitlements: Entitlements,
  options: { allowReadOnly?: boolean } = {},
) {
  if (entitlements.effectiveTier === "SUSPENDED" && !options.allowReadOnly) {
    throw new SessionError(
      "Conta suspensa. Regularize sua assinatura para continuar.",
      403,
    );
  }
}

export async function requireActiveBusinessById(businessId: string) {
  const business = await rawDb.business.findUnique({
    where: { id: businessId },
    select: {
      id: true,
      isActive: true,
      plan: true,
      planId: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
    },
  });
  if (!business) {
    throw new SessionError("Negócio não encontrado", 404);
  }
  const entitlements = await loadBusinessEntitlements(business);
  requireActiveBusiness(entitlements);
  return entitlements;
}

export async function assertMonthlyAppointmentQuota(
  businessId: string,
  entitlements: Entitlements,
) {
  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const count = await rawDb.appointment.count({
    where: {
      businessId,
      createdAt: { gte: startOfMonth },
      status: { not: "CANCELED" },
    },
  });

  if (count >= entitlements.maxMonthlyAppointments) {
    throw new SessionError(
      `Limite mensal de agendamentos do plano (${entitlements.maxMonthlyAppointments}) atingido.`,
      403,
    );
  }
}
