import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { businessDateStringToDbDate } from "@/lib/cash-closing";
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements } from "@/lib/entitlements";
import { calculateFinancialTotals } from "@/lib/financial-rules";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "financialSummary")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }
    const entitlements = await loadBusinessEntitlements(session.business);
    if (!entitlements.allowFinancial) {
      return NextResponse.json(
        { error: "Módulo financeiro não disponível no plano Free." },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const where: Record<string, unknown> = {};
    if (startDate || endDate) {
      where.businessDate = {
        ...(startDate ? { gte: businessDateStringToDbDate(startDate) } : {}),
        ...(endDate ? { lte: businessDateStringToDbDate(endDate) } : {}),
      };
    }

    const db = scopedDb(session.businessId);
    const closings = await db.cashClosing.findMany({
      where,
      include: { items: true },
      orderBy: { businessDate: "desc" },
    });

    const seenAppointmentIds = new Set<string>();
    const closingItems = [];
    for (const closing of closings) {
      for (const item of closing.items) {
        if (seenAppointmentIds.has(item.appointmentId)) continue;
        seenAppointmentIds.add(item.appointmentId);
        closingItems.push({
          status: item.appointmentStatus,
          paymentStatus: item.paymentStatus,
          paymentMethod: item.paymentMethod,
          services: [{ price: toMoneyNumber(item.amount) }],
        });
      }
    }

    const summary = calculateFinancialTotals(closingItems);
    return NextResponse.json({
      ...summary,
      closingsCount: closings.length,
      appointmentsCount: closingItems.length,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
