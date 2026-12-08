import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { calculateFinancialTotals } from "@/lib/financial-rules";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { createCashClosingSchema } from "@/lib/validations/booking";

export async function GET() {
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

    const db = scopedDb(session.businessId);
    const closings = await db.cashClosing.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      closings.map((c) => ({
        ...c,
        totalAmount: toMoneyNumber(c.totalAmount),
        cashAmount: toMoneyNumber(c.cashAmount),
        pixAmount: toMoneyNumber(c.pixAmount),
        cardAmount: toMoneyNumber(c.cardAmount),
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

    const startsAt = new Date(parsed.data.startsAt);
    const endsAt = new Date(parsed.data.endsAt);

    if (startsAt >= endsAt) {
      return NextResponse.json(
        { error: "A data final deve ser posterior à inicial." },
        { status: 400 },
      );
    }

    const db = scopedDb(session.businessId);
    const overlapping = await db.cashClosing.findFirst({
      where: {
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true },
    });

    if (overlapping) {
      return NextResponse.json(
        { error: "Já existe um fechamento de caixa sobreposto a este período." },
        { status: 409 },
      );
    }

    const appointments = await db.appointment.findMany({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startsAt, lte: endsAt },
      },
      include: { services: true },
    });

    const totals = calculateFinancialTotals(appointments);

    const closing = await db.cashClosing.create({
      data: {
        closedByMemberId: session.memberId,
        startsAt,
        endsAt,
        totalAmount: totals.received,
        cashAmount: totals.cashAmount,
        pixAmount: totals.pixAmount,
        cardAmount: totals.cardAmount,
        appointmentsCount: appointments.length,
        notes: parsed.data.notes ?? null,
      } as never,
    });

    return NextResponse.json(
      {
        ...closing,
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
