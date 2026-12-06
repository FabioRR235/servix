import { NextResponse } from "next/server";
import { auth, type SessionRole } from "@/auth";

export type AuthenticatedSession = {
  userId: string;
  memberId: string;
  businessId: string;
  businessSlug: string;
  businessName: string;
  role: SessionRole;
  name: string;
  email: string;
};

export class SessionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates that the current request has an authenticated session with a businessId.
 * Throws SessionError(401) if unauthenticated or SessionError(403) if role is not allowed.
 */
export async function requireSession(
  allowedRoles?: SessionRole[],
): Promise<AuthenticatedSession> {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.id || !user.businessId || !user.memberId) {
    throw new SessionError("Não autorizado", 401);
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new SessionError("Acesso negado", 403);
  }

  return {
    userId: user.id,
    memberId: user.memberId,
    businessId: user.businessId,
    businessSlug: user.businessSlug,
    businessName: user.businessName,
    role: user.role,
    name: user.name ?? "",
    email: user.email ?? "",
  };
}

export async function requireSuperAdmin() {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.id) {
    throw new SessionError("Não autorizado", 401);
  }

  if (!user.isSuperAdmin) {
    throw new SessionError("Acesso restrito ao Super Admin", 403);
  }

  return {
    userId: user.id,
    name: user.name ?? "",
    email: user.email ?? "",
  };
}

export function handleSessionError(error: unknown) {
  if (error instanceof SessionError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
}
