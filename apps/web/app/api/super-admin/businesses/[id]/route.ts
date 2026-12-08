import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const updateBusinessSubscriptionSchema = z.object({
  isActive: z.boolean().optional(),
  plan: z.string().trim().min(2).max(40).optional(),
  planId: z.string().min(1).nullable().optional(),
  subscriptionStatus: z
    .enum(["TRIAL", "FREE", "ACTIVE", "PAST_DUE", "CANCELED", "SUSPENDED"])
    .optional(),
  trialEndsAt: z.string().datetime().nullable().optional(),
});

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;

    const body = await req.json().catch(() => null);
    const parsed = updateBusinessSubscriptionSchema.safeParse(body);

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
      },
    });

    if (!before) {
      return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
    }

    const data: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.trialEndsAt !== undefined) {
      data.trialEndsAt = parsed.data.trialEndsAt
        ? new Date(parsed.data.trialEndsAt)
        : null;
    }

    const updated = await rawDb.$transaction(async (tx) => {
      const biz = await tx.business.update({
        where: { id },
        data,
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
          plan: true,
          planId: true,
          subscriptionStatus: true,
          trialEndsAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SUPER_ADMIN_UPDATE_BUSINESS",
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
