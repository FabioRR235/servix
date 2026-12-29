import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const updateBusinessSuspensionSchema = z.object({
  isActive: z.boolean(),
});

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;

    const body = await req.json().catch(() => null);
    const parsed = updateBusinessSuspensionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const before = await rawDb.business.findUnique({
      where: { id },
      select: {
        id: true,
        isActive: true,
        plan: true,
        planId: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
      },
    });

    if (!before) {
      return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
    }

    const updated = await rawDb.$transaction(async (tx) => {
      const biz = await tx.business.update({
        where: { id },
        data: { isActive: parsed.data.isActive },
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
          plan: true,
          planId: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: parsed.data.isActive
            ? "SUPER_ADMIN_REACTIVATE_BUSINESS"
            : "SUPER_ADMIN_SUSPEND_BUSINESS",
          targetType: "Business",
          targetId: id,
          before: before as never,
          after: biz as never,
        },
      });

      return biz;
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleSessionError(error);
  }
}
