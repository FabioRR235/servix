import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rawDb } from "@/lib/db";

const acceptInviteSchema = z.object({
  token: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20).optional(),
  password: z.string().min(6).max(100),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const invite = await rawDb.memberInvite.findUnique({
    where: { token: parsed.data.token },
  });

  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) {
    return NextResponse.json(
      { error: "Convite inválido ou expirado." },
      { status: 400 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const member = await rawDb.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email: invite.email },
      update: {},
      create: {
        name: parsed.data.name,
        email: invite.email,
        phone: parsed.data.phone ?? null,
        passwordHash,
      },
    });

    const createdMember = await tx.businessMember.create({
      data: {
        businessId: invite.businessId,
        userId: user.id,
        role: invite.role,
        isActive: true,
        canAcceptAppointments: true,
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
