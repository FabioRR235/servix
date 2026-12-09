import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { enqueueEmail } from "@/lib/mail";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { updateAppointmentSchema } from "@/lib/validations/booking";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);

    const body = await req.json().catch(() => null);
    const parsed = updateAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    if (parsed.data.paymentStatus && !can(session.role, "receivePayment", "appointments")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }
    if (parsed.data.status && !can(session.role, "update", "appointments")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const db = scopedDb(session.businessId);
    const existing = await db.appointment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Agendamento não encontrado" },
        { status: 404 },
      );
    }

    if (session.role === "STAFF" && existing.memberId !== session.memberId) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) {
      data.status = parsed.data.status;
    }
    if (parsed.data.notes !== undefined) {
      data.notes = parsed.data.notes;
    }

    // Never overwrite PAID back to PENDING accidentally
    if (parsed.data.paymentStatus !== undefined) {
      if (!(existing.paymentStatus === "PAID" && parsed.data.paymentStatus === "PENDING")) {
        if (
          parsed.data.paymentStatus === "PAID" &&
          !parsed.data.paymentMethod &&
          !existing.paymentMethod
        ) {
          return NextResponse.json(
            { error: "Informe o método de pagamento ao marcar como pago." },
            { status: 400 },
          );
        }
        data.paymentStatus = parsed.data.paymentStatus;
        if (parsed.data.paymentStatus === "PAID") {
          data.receivedByMemberId = session.memberId;
          if (!existing.paidAt) {
            data.paidAt = new Date();
          }
        }
      }
    }

    if (parsed.data.paymentMethod !== undefined) {
      data.paymentMethod = parsed.data.paymentMethod;
    }

    const updated = await db.appointment.update({
      where: { id },
      data,
      include: {
        client: { select: { id: true, name: true, phone: true, email: true } },
        services: true,
      },
    });

    if (updated.client?.email && parsed.data.status && parsed.data.status !== existing.status) {
      const appUrl = (
        process.env.APP_URL ||
        process.env.AUTH_URL ||
        "http://localhost:3000"
      ).replace(/\/+$/, "");

      if (parsed.data.status === "COMPLETED" && updated.reviewToken) {
        await enqueueEmail({
          businessId: session.businessId,
          to: updated.client.email,
          template: "appointment_review_request",
          payload: {
            businessName: session.businessName,
            reviewUrl: `${appUrl}/b/${session.businessSlug}/avaliar?appointmentId=${updated.id}&token=${updated.reviewToken}`,
          },
        }).catch((err) => console.warn("Falha ao enfileirar review_request:", err));
      } else if (parsed.data.status === "CANCELED") {
        await enqueueEmail({
          businessId: session.businessId,
          to: updated.client.email,
          template: "appointment_canceled",
          payload: {
            businessName: session.businessName,
            dateLabel: updated.startsAt.toISOString(),
          },
        }).catch((err) => console.warn("Falha ao enfileirar appointment_canceled:", err));
      }
    }

    return NextResponse.json({
      ...updated,
      services: updated.services.map((s) => ({
        ...s,
        price: toMoneyNumber(s.price),
      })),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
