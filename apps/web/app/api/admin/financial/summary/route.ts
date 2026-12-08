import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { loadBusinessEntitlements } from "@/lib/entitlements";
import { calculateFinancialTotals } from "@/lib/financial-rules";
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
      where.startsAt = {
        ...(startDate ? { gte: new Date(`${startDate}T00:00:00.000Z`) } : {}),
        ...(endDate ? { lte: new Date(`${endDate}T23:59:59.999Z`) } : {}),
      };
    }

    const db = scopedDb(session.businessId);
    const appointments = await db.appointment.findMany({
      where,
      include: { services: true },
    });

    const summary = calculateFinancialTotals(appointments);
    return NextResponse.json({
      ...summary,
      appointmentsCount: appointments.length,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
