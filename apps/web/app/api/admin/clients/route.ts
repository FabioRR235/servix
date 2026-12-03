import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { isAppointmentPendingPayment } from "@/lib/financial-rules";
import { can } from "@/lib/rbac";

export async function GET() {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "clients")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const db = scopedDb(session.businessId);
    const clients = await db.client.findMany({
      where:
        session.role === "STAFF"
          ? { appointments: { some: { memberId: session.memberId } } }
          : undefined,
      include: {
        appointments: {
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            startsAt: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      clients.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        notes: c.notes,
        totalAppointments: c.appointments.length,
        hasPendingPayment: c.appointments.some((a) =>
          isAppointmentPendingPayment(a),
        ),
      })),
    );
  } catch (error) {
    return handleSessionError(error);
  }
}
