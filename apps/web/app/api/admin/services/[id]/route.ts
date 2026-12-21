import { NextResponse } from "next/server";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { requireActiveBusinessById } from "@/lib/entitlements";
import { toMoneyNumber } from "@/lib/money";
import { can } from "@/lib/rbac";
import { serviceSchema } from "@/lib/validations/service";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    await requireActiveBusinessById(session.businessId);
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "services")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = serviceSchema.safeParse({
      ...body,
      durationMinutes: Number(body?.durationMinutes),
      price: Number(body?.price),
    });

    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const db = scopedDb(session.businessId);
    const existing = await db.service.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Serviço não encontrado" }, { status: 404 });
    }

    const updated = await db.service.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({
      ...updated,
      price: toMoneyNumber(updated.price),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await requireSession();
    await requireActiveBusinessById(session.businessId);
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "delete", "services")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { id } = await params;
    const db = scopedDb(session.businessId);
    const existing = await db.service.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Serviço não encontrado" }, { status: 404 });
    }

    await db.service.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleSessionError(error);
  }
}
