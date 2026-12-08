import { NextResponse } from "next/server";
import { auth, type SessionRole } from "@/auth";
import { rawDb } from "@/lib/db";

export type AuthenticatedSession = {
  userId: string;
  memberId: string;
  businessId: string;
  businessSlug: string;
  businessName: string;
  role: SessionRole;
  name: string;
  email: string;
  canViewAllAppointments: boolean;
  business: {
    id: string;
    plan: string;
    planId: string | null;
    subscriptionStatus: string;
    trialEndsAt: Date | null;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
  };
};

export class SessionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates that the current request has an authenticated session,
 * revalidates membership & business active status in the database,
 * and enforces optional allowedRoles.
 */
export async function requireSession(
  allowedRoles?: SessionRole[],
): Promise<AuthenticatedSession> {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.id || !user.businessId || !user.memberId) {
    throw new SessionError("Não autorizado", 401);
  }

  const member = await rawDb.businessMember.findFirst({
    where: {
      id: user.memberId,
      userId: user.id,
      businessId: user.businessId,
      isActive: true,
      business: { isActive: true },
    },
    select: {
      role: true,
      canViewAllAppointments: true,
      business: {
        select: {
          id: true,
          slug: true,
          name: true,
          plan: true,
          planId: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
        },
      },
    },
  });

  if (!member) {
    throw new SessionError("Acesso revogado ou negócio inativo", 401);
  }

  const effectiveRole = member.role as SessionRole;
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    throw new SessionError("Acesso negado", 403);
  }

  return {
    userId: user.id,
    memberId: user.memberId,
    businessId: member.business.id,
    businessSlug: member.business.slug,
    businessName: member.business.name,
    role: effectiveRole,
    name: user.name ?? "",
    email: user.email ?? "",
    canViewAllAppointments: member.canViewAllAppointments,
    business: {
      id: member.business.id,
      plan: member.business.plan,
      planId: member.business.planId,
      subscriptionStatus: member.business.subscriptionStatus,
      trialEndsAt: member.business.trialEndsAt,
      currentPeriodEnd: member.business.currentPeriodEnd,
      cancelAtPeriodEnd: member.business.cancelAtPeriodEnd,
    },
  };
}

export async function requireSuperAdmin() {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.id) {
    throw new SessionError("Não autorizado", 401);
  }

  const dbUser = await rawDb.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, email: true, isSuperAdmin: true },
  });

  if (!dbUser || !dbUser.isSuperAdmin) {
    throw new SessionError("Acesso restrito ao Super Admin", 403);
  }

  return {
    userId: dbUser.id,
    name: dbUser.name ?? "",
    email: dbUser.email ?? "",
  };
}

export function handleSessionError(error: unknown) {
  if (error instanceof SessionError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
}
