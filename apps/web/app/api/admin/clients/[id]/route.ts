import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { isAppointmentPendingPayment } from "@/lib/financial-rules";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "clients")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { id } = await params;
    const db = scopedDb(session.businessId);

    const client = await db.client.findUnique({
      where: { id },
      include: {
        appointments: {
          where:
            session.role === "STAFF"
              ? { memberId: session.memberId }
              : undefined,
          include: {
            services: true,
            review: true,
          },
          orderBy: { startsAt: "desc" },
        },
        reviews: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!client) {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ...client,
      hasPendingPayment: client.appointments.some((a) =>
        isAppointmentPendingPayment(a),
      ),
      appointments: client.appointments.map((a) => ({
        ...a,
        services: a.services.map((s) => ({
          ...s,
          price: toMoneyNumber(s.price),
        })),
      })),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
