import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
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
        where: { acceptedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ members, invites });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "create", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = inviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const db = scopedDb(session.businessId);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60_000); // 48h

    const invite = await db.memberInvite.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        token: randomUUID(),
        expiresAt,
      } as never,
    });

    return NextResponse.json(invite, { status: 201 });
  } catch (error) {
    return handleSessionError(error);
  }
}
