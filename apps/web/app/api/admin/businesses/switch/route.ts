import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const switchSchema = z.object({
  businessId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await requireSession();
    const memberships = await rawDb.businessMember.findMany({
      where: {
        userId: session.userId,
        isActive: true,
        business: { isActive: true },
      },
      select: {
        id: true,
        role: true,
        business: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      activeBusinessId: session.businessId,
      businesses: memberships.map((m) => ({
        memberId: m.id,
        role: m.role,
        businessId: m.business.id,
        name: m.business.name,
        slug: m.business.slug,
      })),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json().catch(() => null);
    const parsed = switchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "businessId obrigatório" }, { status: 400 });
    }

    const membership = await rawDb.businessMember.findFirst({
      where: {
        userId: session.userId,
        businessId: parsed.data.businessId,
        isActive: true,
        business: { isActive: true },
      },
      select: {
        id: true,
        role: true,
        business: { select: { id: true, slug: true, name: true } },
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Você não possui acesso ativo a este negócio." },
        { status: 403 },
      );
    }

    return NextResponse.json({
      memberId: membership.id,
      businessId: membership.business.id,
      businessSlug: membership.business.slug,
      businessName: membership.business.name,
      role: membership.role,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
