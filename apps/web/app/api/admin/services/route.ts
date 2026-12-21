import { NextResponse } from "next/server";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { requireActiveBusinessById } from "@/lib/entitlements";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { serviceSchema } from "@/lib/validations/service";

export async function GET() {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "services")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const db = scopedDb(session.businessId);
    const services = await db.service.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      services.map((s) => ({ ...s, price: toMoneyNumber(s.price) })),
    );
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    await requireActiveBusinessById(session.businessId);
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "create", "services")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const db = scopedDb(session.businessId);
    const service = await db.service.create({
      data: parsed.data as never,
    });

    return NextResponse.json(
      { ...service, price: toMoneyNumber(service.price) },
      { status: 201 },
    );
  } catch (error) {
    return handleSessionError(error);
  }
}
