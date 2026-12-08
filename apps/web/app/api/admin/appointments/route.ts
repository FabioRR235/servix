import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "appointments")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const date = searchParams.get("date"); // YYYY-MM-DD
    const memberIdParam = searchParams.get("memberId");

    const where: Record<string, unknown> = {};
    if (session.role === "STAFF" && !session.canViewAllAppointments) {
      where.memberId = session.memberId;
    } else if (memberIdParam) {
      where.memberId = memberIdParam;
    }

    if (status) {
      where.status = status;
    }

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      where.startsAt = { gte: start, lte: end };
    }

    const db = scopedDb(session.businessId);
    const appointments = await db.appointment.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, phone: true, email: true } },
        member: { include: { user: { select: { name: true } } } },
        services: true,
        review: true,
      },
      orderBy: { startsAt: "asc" },
    });

    return NextResponse.json(
      appointments.map((appt) => ({
        ...appt,
        client:
          session.role === "STAFF" && appt.client
            ? {
                ...appt.client,
                phone:
                  appt.client.phone.length > 4
                    ? `${"*".repeat(appt.client.phone.length - 4)}${appt.client.phone.slice(-4)}`
                    : appt.client.phone,
              }
            : appt.client,
        services: appt.services.map((s) => ({
          ...s,
          price: toMoneyNumber(s.price),
        })),
      })),
    );
  } catch (error) {
    return handleSessionError(error);
  }
}
