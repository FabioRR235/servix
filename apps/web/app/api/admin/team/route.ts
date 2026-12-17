import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { rawDb, scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { enqueueEmail } from "@/lib/mail";
import { deriveInviteStatus } from "@/lib/invite-status";
import { can } from "@/lib/rbac";

const inviteMemberSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
  role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
});

export async function GET() {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const db = scopedDb(session.businessId);
    const [members, invites] = await Promise.all([
      db.businessMember.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          memberServices: { select: { serviceId: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      db.memberInvite.findMany({
        select: {
          id: true,
          email: true,
          role: true,
          acceptedAt: true,
          revokedAt: true,
          expiresAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const now = new Date();
    const mappedInvites = invites.map((inv) => ({
      ...inv,
      status: deriveInviteStatus(inv, now),
    }));

    return NextResponse.json({ members, invites: mappedInvites });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "create", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);
    if (!entitlements.allowTeam) {
      return NextResponse.json(
        { error: "Convites de equipe não estão disponíveis no plano atual." },
        { status: 403 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = inviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const db = scopedDb(session.businessId);

    const [activeMembersCount, pendingInvitesCount, existingMember, existingInvite] =
      await Promise.all([
        db.businessMember.count({ where: { isActive: true } }),
        db.memberInvite.count({
          where: { acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
        }),
        rawDb.businessMember.findFirst({
          where: {
            businessId: session.businessId,
            user: { email },
          },
          select: { id: true, isActive: true },
        }),
        db.memberInvite.findFirst({
          where: {
            email,
            acceptedAt: null,
            revokedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { id: true },
        }),
      ]);

    if (existingMember?.isActive) {
      return NextResponse.json(
        { error: "Este e-mail já faz parte da equipe." },
        { status: 409 },
      );
    }

    if (existingInvite) {
      return NextResponse.json(
        { error: "Já existe um convite pendente para este e-mail." },
        { status: 409 },
      );
    }

    if (activeMembersCount + pendingInvitesCount >= entitlements.maxProfessionals) {
      return NextResponse.json(
        {
          error: `Limite de ${entitlements.maxProfessionals} profissionais do plano atingido.`,
        },
        { status: 403 },
      );
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 48 * 60 * 60_000);

    const invite = await db.memberInvite.create({
      data: {
        email,
        role: parsed.data.role,
        token: tokenHash,
        expiresAt,
      } as never,
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    const appUrl = (
      process.env.APP_URL ||
      process.env.AUTH_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");

    await enqueueEmail({
      businessId: session.businessId,
      to: email,
      template: "staff_invite",
      payload: {
        businessName: session.businessName,
        role: parsed.data.role,
        inviteUrl: `${appUrl}/convite/${rawToken}`,
      },
    }).catch((err) => console.warn("Falha ao enfileirar staff_invite:", err));

    return NextResponse.json(invite, { status: 201 });
  } catch (error) {
    return handleSessionError(error);
  }
}
