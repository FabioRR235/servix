import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

const planSchema = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Z0-9_]+$/),
  name: z.string().trim().min(2).max(80),
  priceCents: z.number().int().min(0),
  isActive: z.boolean().default(true),
  mpPlanId: z.string().trim().nullable().optional(),
  limits: z.object({
    maxProfessionals: z.number().int().min(1),
    maxMonthlyAppointments: z.number().int().min(1),
    allowTeam: z.boolean(),
    allowFinancial: z.boolean(),
    allowCustomTheme: z.boolean(),
  }),
});

export async function GET() {
  try {
    await requireSuperAdmin();
    const plans = await rawDb.plan.findMany({
      orderBy: { priceCents: "asc" },
    });
    return NextResponse.json(plans);
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json().catch(() => null);
    const parsed = planSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const plan = await rawDb.$transaction(async (tx) => {
      const created = await tx.plan.create({
        data: {
          code: parsed.data.code,
          name: parsed.data.name,
          priceCents: parsed.data.priceCents,
          isActive: parsed.data.isActive,
          mpPlanId: parsed.data.mpPlanId ?? null,
          limits: parsed.data.limits as never,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SUPER_ADMIN_CREATE_PLAN",
          targetType: "Plan",
          targetId: created.id,
          after: created as never,
        },
      });

      return created;
    });

    return NextResponse.json(plan, { status: 201 });
  } catch (error) {
    return handleSessionError(error);
  }
}
