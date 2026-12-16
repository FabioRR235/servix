import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { rawDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { passwordSchema } from "@/lib/validations/password";
import { optionalPhoneSchema } from "@/lib/validations/phone";

const acceptInviteSchema = z.object({
  token: z.string().min(1),
  name: z.string().trim().min(2).max(80).optional(),
  phone: optionalPhoneSchema,
  password: passwordSchema.optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:invite-accept:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde um instante." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const invite = await rawDb.memberInvite.findUnique({
    where: { token: tokenHash },
  });

  if (
    !invite ||
    invite.revokedAt ||
    invite.acceptedAt ||
    invite.expiresAt <= new Date()
  ) {
    return NextResponse.json(
      { error: "Convite inválido, revogado ou expirado." },
      { status: 400 },
    );
  }

  const existingUser = await rawDb.user.findUnique({
    where: { email: invite.email },
    select: { id: true, email: true },
  });

  if (existingUser) {
    const session = await auth();
    if (!session?.user?.email || session.user.email.toLowerCase() !== invite.email.toLowerCase()) {
      return NextResponse.json(
        {
          error: "Já existe uma conta com este e-mail. Faça login antes de aceitar o convite.",
          requiresLogin: true,
        },
        { status: 401 },
      );
    }

    const alreadyMember = await rawDb.businessMember.findUnique({
      where: {
        userId_businessId: {
          userId: existingUser.id,
          businessId: invite.businessId,
        },
      },
    });

    if (alreadyMember) {
      return NextResponse.json(
        { error: "Você já faz parte deste negócio." },
        { status: 409 },
      );
    }

    const member = await rawDb.$transaction(async (tx) => {
      const createdMember = await tx.businessMember.create({
        data: {
          businessId: invite.businessId,
          userId: existingUser.id,
          role: invite.role,
          isActive: true,
          canAcceptAppointments: true,
          canViewAllAppointments: false,
        },
      });

      await tx.business.update({
        where: { id: invite.businessId },
        data: { mode: "TEAM" },
      });

      await tx.memberInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });

      return createdMember;
    });

    return NextResponse.json({ memberId: member.id }, { status: 201 });
  }

  if (!parsed.data.name || !parsed.data.password) {
    return NextResponse.json(
      { error: "Informe nome e senha (mínimo 8 caracteres) para criar sua conta." },
      { status: 400 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const member = await rawDb.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: parsed.data.name!,
        email: invite.email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        emailVerifiedAt: new Date(),
      },
    });

    const createdMember = await tx.businessMember.create({
      data: {
        businessId: invite.businessId,
        userId: user.id,
        role: invite.role,
        isActive: true,
        canAcceptAppointments: true,
        canViewAllAppointments: false,
      },
    });

    await tx.business.update({
      where: { id: invite.businessId },
      data: { mode: "TEAM" },
    });

    await tx.memberInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    });

    return createdMember;
  });

  return NextResponse.json({ memberId: member.id }, { status: 201 });
}
