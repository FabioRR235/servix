import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { isValidCalendarDate } from "@/lib/availability";
import {
  businessDateStringToDbDate,
  dbDateToDateString,
  getBusinessDateString,
  getBusinessDayUtcRange,
  getPendingCashClosingsForBusiness,
} from "@/lib/cash-closing";
import { rawDb, scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { calculateFinancialTotals, getAppointmentTotal } from "@/lib/financial-rules";
import { enqueueEmail } from "@/lib/mail";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { createCashClosingSchema } from "@/lib/validations/booking";

function formatAppointmentDateLabel(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "cashClosing")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }
    const entitlements = await loadBusinessEntitlements(session.business);
    if (!entitlements.allowFinancial) {
      return NextResponse.json(
        { error: "Módulo de caixa e financeiro não disponível no plano Free." },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(req.url);
    if (searchParams.get("pending") === "1") {
      const pending = await getPendingCashClosingsForBusiness(
        session.businessId,
        session.business.timezone,
      );
      return NextResponse.json({ pending });
    }

    const dateParam = searchParams.get("date");
    if (dateParam) {
      if (!isValidCalendarDate(dateParam)) {
        return NextResponse.json(
          { error: "Data comercial inválida." },
          { status: 400 },
        );
      }
      const { startsAt, endsAt } = getBusinessDayUtcRange(
        dateParam,
        session.business.timezone,
      );
      const db = scopedDb(session.businessId);
      const appointments = await db.appointment.findMany({
        where: {
          startsAt: { gte: startsAt, lte: endsAt },
        },
        include: {
          client: { select: { id: true, name: true, phone: true, email: true } },
          services: true,
        },
        orderBy: { startsAt: "asc" },
      });

      return NextResponse.json({
        businessDate: dateParam,
        appointments: appointments.map((a) => ({
          id: a.id,
          clientName: a.client.name,
          clientEmail: a.client.email,
          serviceNames: a.services.map((s) => s.serviceName),
          startsAt: a.startsAt.toISOString(),
          endsAt: a.endsAt.toISOString(),
          status: a.status,
          paymentStatus: a.paymentStatus,
          paymentMethod: a.paymentMethod,
          totalAmount: getAppointmentTotal(a.services),
        })),
      });
    }

    const db = scopedDb(session.businessId);
    const closings = await db.cashClosing.findMany({
      orderBy: [{ businessDate: "desc" }, { createdAt: "desc" }],
      include: {
        items: {
          orderBy: { startsAt: "asc" },
        },
      },
    });

    return NextResponse.json(
      closings.map((c) => ({
        ...c,
        businessDate: dbDateToDateString(c.businessDate),
        totalAmount: toMoneyNumber(c.totalAmount),
        cashAmount: toMoneyNumber(c.cashAmount),
        pixAmount: toMoneyNumber(c.pixAmount),
        cardAmount: toMoneyNumber(c.cardAmount),
        items: c.items.map((item) => ({
          ...item,
          amount: toMoneyNumber(item.amount),
        })),
      })),
    );
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "create", "cashClosing")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }
    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);
    if (!entitlements.allowFinancial) {
      return NextResponse.json(
        { error: "Módulo de caixa e financeiro não disponível no plano Free." },
        { status: 403 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = createCashClosingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const timezone = session.business.timezone;
    const todayStr = getBusinessDateString(new Date(), timezone);
    const businessDateStr =
      parsed.data.businessDate ??
      getBusinessDateString(
        parsed.data.startsAt ? new Date(parsed.data.startsAt) : new Date(),
        timezone,
      );

    if (!isValidCalendarDate(businessDateStr)) {
      return NextResponse.json(
        { error: "Data comercial inválida." },
        { status: 400 },
      );
    }

    if (businessDateStr > todayStr) {
      return NextResponse.json(
        { error: "Não é possível fechar o caixa de uma data futura." },
        { status: 400 },
      );
    }

    const dbBusinessDate = businessDateStringToDbDate(businessDateStr);
    const { startsAt, endsAt } = getBusinessDayUtcRange(businessDateStr, timezone);

    const updatesMap = new Map(
      (parsed.data.updates ?? []).map((u) => [u.appointmentId, u]),
    );

    const emailNotifications: Array<{
      to: string;
      template: "appointment_review_request" | "appointment_canceled";
      payload: Record<string, unknown>;
    }> = [];

    const appUrl = (
      process.env.APP_URL ||
      process.env.AUTH_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");

    let closing;
    try {
      closing = await rawDb.$transaction(async (tx) => {
        const existing = await tx.cashClosing.findFirst({
          where: {
            businessId: session.businessId,
            businessDate: dbBusinessDate,
          },
          select: { id: true },
        });

        if (existing) {
          throw new Error("DUPLICATE_CLOSING");
        }

        const dayAppointments = await tx.appointment.findMany({
          where: {
            businessId: session.businessId,
            startsAt: { gte: startsAt, lte: endsAt },
          },
          include: {
            client: { select: { name: true, email: true } },
            services: true,
          },
        });

        const finalAppointments = [];
        for (const appt of dayAppointments) {
          const patch = updatesMap.get(appt.id);
          let status = appt.status;
          let paymentStatus = appt.paymentStatus;
          let paymentMethod = appt.paymentMethod;

          if (patch) {
            status = patch.status;
            paymentStatus =
              status === "COMPLETED" ? patch.paymentStatus : "PENDING";
            paymentMethod =
              status === "COMPLETED" && paymentStatus === "PAID"
                ? (patch.paymentMethod ?? null)
                : null;

            if (paymentStatus === "PAID" && !paymentMethod) {
              throw new Error("PAID_WITHOUT_METHOD");
            }

            if (
              status !== appt.status ||
              paymentStatus !== appt.paymentStatus ||
              paymentMethod !== appt.paymentMethod
            ) {
              await tx.appointment.update({
                where: { id: appt.id },
                data: {
                  status,
                  paymentStatus,
                  paymentMethod,
                  ...(paymentStatus === "PAID" && !appt.paidAt
                    ? { paidAt: new Date(), receivedByMemberId: session.memberId }
                    : {}),
                },
              });

              if (appt.client.email && status !== appt.status) {
                if (status === "COMPLETED" && appt.reviewToken) {
                  emailNotifications.push({
                    to: appt.client.email,
                    template: "appointment_review_request",
                    payload: {
                      businessName: session.businessName,
                      reviewUrl: `${appUrl}/b/${session.businessSlug}/avaliar?appointmentId=${appt.id}&token=${appt.reviewToken}`,
                    },
                  });
                } else if (status === "CANCELED") {
                  emailNotifications.push({
                    to: appt.client.email,
                    template: "appointment_canceled",
                    payload: {
                      businessName: session.businessName,
                      dateLabel: formatAppointmentDateLabel(
                        appt.startsAt,
                        timezone,
                      ),
                    },
                  });
                }
              }
            }
          }

          if (
            (status === "CANCELED" || status === "NO_SHOW") &&
            paymentStatus === "PAID"
          ) {
            paymentStatus = "PENDING";
            paymentMethod = null;
          }

          finalAppointments.push({
            ...appt,
            status,
            paymentStatus,
            paymentMethod,
          });
        }

        const activeAppointments = finalAppointments.filter(
          (a) => a.status !== "CANCELED" && a.status !== "NO_SHOW",
        );

        const totals = calculateFinancialTotals(activeAppointments);

        const created = await tx.cashClosing.create({
          data: {
            businessId: session.businessId,
            closedByMemberId: session.memberId,
            businessDate: dbBusinessDate,
            startsAt,
            endsAt,
            totalAmount: totals.received,
            cashAmount: totals.cashAmount,
            pixAmount: totals.pixAmount,
            cardAmount: totals.cardAmount,
            appointmentsCount: activeAppointments.length,
            notes: parsed.data.notes ?? null,
          },
        });

        if (finalAppointments.length > 0) {
          await tx.cashClosingItem.createMany({
            data: finalAppointments.map((a) => ({
              businessId: session.businessId,
              cashClosingId: created.id,
              appointmentId: a.id,
              clientName: a.client.name,
              serviceNames: a.services.map((s) => s.serviceName),
              appointmentStatus: a.status,
              paymentStatus: a.paymentStatus,
              paymentMethod: a.paymentMethod,
              amount: getAppointmentTotal(a.services),
              startsAt: a.startsAt,
            })),
          });
        }

        return created;
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "DUPLICATE_CLOSING") {
        return NextResponse.json(
          { error: "Já existe um fechamento de caixa para este dia." },
          { status: 409 },
        );
      }
      if (err instanceof Error && err.message === "PAID_WITHOUT_METHOD") {
        return NextResponse.json(
          { error: "Selecione o método de pagamento para todos os atendimentos pagos." },
          { status: 400 },
        );
      }
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? (err as { code?: string }).code
          : undefined;
      if (code === "P2002") {
        return NextResponse.json(
          { error: "Já existe um fechamento de caixa para este dia." },
          { status: 409 },
        );
      }
      throw err;
    }

    // Send notifications once after the transaction has committed
    for (const notif of emailNotifications) {
      await enqueueEmail({
        businessId: session.businessId,
        to: notif.to,
        template: notif.template,
        payload: notif.payload,
      }).catch((err) =>
        console.warn(`Falha ao enfileirar ${notif.template}:`, err),
      );
    }

    return NextResponse.json(
      {
        ...closing,
        businessDate: dbDateToDateString(closing.businessDate),
        totalAmount: toMoneyNumber(closing.totalAmount),
        cashAmount: toMoneyNumber(closing.cashAmount),
        pixAmount: toMoneyNumber(closing.pixAmount),
        cardAmount: toMoneyNumber(closing.cardAmount),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleSessionError(error);
  }
}
