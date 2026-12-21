import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { rawDb, scopedDb } from "@/lib/db";
import { requireActiveBusinessById } from "@/lib/entitlements";
import { can } from "@/lib/rbac";

const updateMemberSchema = z.object({
  isActive: z.boolean().optional(),
  canAcceptAppointments: z.boolean().optional(),
  role: z.enum(["ADMIN", "STAFF"]).optional(),
  serviceIds: z.array(z.string().min(1)).optional(),
});

type Params = {
  params: Promise<{ memberId: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    await requireActiveBusinessById(session.businessId);
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "team")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { memberId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const db = scopedDb(session.businessId);
    const existing = await db.businessMember.findUnique({
      where: { id: memberId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Membro não encontrado" },
        { status: 404 },
      );
    }

    const futureAppointmentsCount =
      parsed.data.isActive === false
        ? await db.appointment.count({
            where: {
              memberId,
              startsAt: { gt: new Date() },
              status: { in: ["PENDING", "CONFIRMED"] },
            },
          })
        : 0;

    const updated = await rawDb.$transaction(async (tx) => {
      const txDb = scopedDb(session.businessId, tx as never);

      const member = await txDb.businessMember.update({
        where: { id: memberId },
        data: {
          ...(parsed.data.isActive !== undefined
            ? { isActive: parsed.data.isActive }
            : {}),
          ...(parsed.data.canAcceptAppointments !== undefined
            ? { canAcceptAppointments: parsed.data.canAcceptAppointments }
            : {}),
          ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        },
      });

      if (parsed.data.serviceIds) {
        await txDb.memberService.deleteMany({ where: { memberId } });
        if (parsed.data.serviceIds.length > 0) {
          await txDb.memberService.createMany({
            data: parsed.data.serviceIds.map((serviceId) => ({
              memberId,
              serviceId,
            })) as never,
          });
        }
      }

      return member;
    });

    return NextResponse.json({
      member: updated,
      futureAppointmentsCount,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
