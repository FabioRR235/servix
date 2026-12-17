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
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { calculateFinancialTotals } from "@/lib/financial-rules";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { createCashClosingSchema } from "@/lib/validations/booking";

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

    const db = scopedDb(session.businessId);
    const closings = await db.cashClosing.findMany({
      orderBy: [{ businessDate: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(
      closings.map((c) => ({
        ...c,
        businessDate: dbDateToDateString(c.businessDate),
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

    const db = scopedDb(session.businessId);
    const existing = await db.cashClosing.findFirst({
      where: { businessDate: dbBusinessDate },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Já existe um fechamento de caixa para este dia." },
        { status: 409 },
      );
    }

    const appointments = await db.appointment.findMany({
      where: {
        startsAt: { gte: startsAt, lte: endsAt },
        status: { notIn: ["CANCELED", "NO_SHOW"] },
      },
      include: { services: true },
    });

    const totals = calculateFinancialTotals(appointments);

    let closing;
    try {
      closing = await db.cashClosing.create({
        data: {
          closedByMemberId: session.memberId,
          businessDate: dbBusinessDate,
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
    } catch (err: unknown) {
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
