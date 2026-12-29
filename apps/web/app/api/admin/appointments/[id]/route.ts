import { NextResponse } from "next/server";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import {
  businessDateStringToDbDate,
  getBusinessDateString,
} from "@/lib/cash-closing";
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
    await requireNoPendingCashClosing(session);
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
    const existing = await db.appointment.findUnique({
      where: { id },
      include: { cashClosingItem: { select: { id: true } } },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Agendamento não encontrado" },
        { status: 404 },
      );
    }

    if (session.role === "STAFF" && existing.memberId !== session.memberId) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    // Block modifications to appointments belonging to a finalized cash closing
    const appointmentDateStr = getBusinessDateString(
      existing.startsAt,
      session.business.timezone,
    );
    const dayClosing = await db.cashClosing.findFirst({
      where: { businessDate: businessDateStringToDbDate(appointmentDateStr) },
      select: { id: true },
    });
    if (existing.cashClosingItem || dayClosing) {
      return NextResponse.json(
        {
          error:
            "Este atendimento pertence a um fechamento de caixa já finalizado e não pode ser alterado sem procedimento de reabertura.",
        },
        { status: 409 },
      );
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
        const formattedDate = new Intl.DateTimeFormat("pt-BR", {
          timeZone: session.business.timezone,
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(updated.startsAt);
        await enqueueEmail({
          businessId: session.businessId,
          to: updated.client.email,
          template: "appointment_canceled",
          payload: {
            businessName: session.businessName,
            dateLabel: formattedDate,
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
