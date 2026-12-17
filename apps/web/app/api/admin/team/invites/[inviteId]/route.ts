import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { enqueueEmail } from "@/lib/mail";
import { can } from "@/lib/rbac";

type Params = {
  params: Promise<{ inviteId: string }>;
};

export async function POST(_req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "create", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);

    const { inviteId } = await params;
    const db = scopedDb(session.businessId);
    const invite = await db.memberInvite.findUnique({ where: { id: inviteId } });

    if (!invite || invite.acceptedAt || invite.revokedAt) {
      return NextResponse.json(
        { error: "Convite não encontrado ou já encerrado." },
        { status: 404 },
      );
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 48 * 60 * 60_000);

    const updated = await db.memberInvite.update({
      where: { id: inviteId },
      data: { token: tokenHash, expiresAt },
      select: { id: true, email: true, role: true, expiresAt: true },
    });

    const appUrl = (
      process.env.APP_URL ||
      process.env.AUTH_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");

    await enqueueEmail({
      businessId: session.businessId,
      to: updated.email,
      template: "staff_invite",
      payload: {
        businessName: session.businessName,
        role: updated.role,
        inviteUrl: `${appUrl}/convite/${rawToken}`,
      },
    }).catch((err) => console.warn("Falha ao reenviar staff_invite:", err));

    return NextResponse.json(updated);
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "delete", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { inviteId } = await params;
    const db = scopedDb(session.businessId);
    const invite = await db.memberInvite.findUnique({ where: { id: inviteId } });

    if (!invite || invite.acceptedAt || invite.revokedAt) {
      return NextResponse.json(
        { error: "Convite não encontrado ou já encerrado." },
        { status: 404 },
      );
    }

    await db.memberInvite.update({
      where: { id: inviteId },
      data: { revokedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleSessionError(error);
  }
}
