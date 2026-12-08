import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  priceCents: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  mpPlanId: z.string().trim().nullable().optional(),
  limits: z
    .object({
      maxProfessionals: z.number().int().min(1),
      maxMonthlyAppointments: z.number().int().min(1),
      allowTeam: z.boolean(),
      allowFinancial: z.boolean(),
      allowCustomTheme: z.boolean(),
    })
    .optional(),
});

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;

    const body = await req.json().catch(() => null);
    const parsed = updatePlanSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const before = await rawDb.plan.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    }

    const updated = await rawDb.$transaction(async (tx) => {
      const plan = await tx.plan.update({
        where: { id },
        data: {
          ...parsed.data,
          limits: parsed.data.limits ? (parsed.data.limits as never) : undefined,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SUPER_ADMIN_UPDATE_PLAN",
          targetType: "Plan",
          targetId: id,
          before: before as never,
          after: plan as never,
        },
      });

      return plan;
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleSessionError(error);
  }
}
