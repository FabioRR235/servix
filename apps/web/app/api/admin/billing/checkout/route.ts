import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { createMpPreapproval } from "@/lib/mercadopago";

const checkoutSchema = z.object({
  planId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await req.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Plano obrigatório" }, { status: 400 });
    }

    const plan = await rawDb.plan.findFirst({
      where: { id: parsed.data.planId, isActive: true },
    });
    if (!plan || plan.priceCents <= 0) {
      return NextResponse.json(
        { error: "Plano pago não encontrado" },
        { status: 404 },
      );
    }

    const appUrl = (
      process.env.APP_URL ||
      process.env.AUTH_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");

    const preapproval = await createMpPreapproval({
      reason: `Servix - ${plan.name}`,
      payerEmail: process.env.MP_TEST_PAYER_EMAIL?.trim() || session.email,
      externalReference: session.businessId,
      backUrl: `${appUrl}/admin/plano?status=retorno`,
      preapprovalPlanId: plan.mpPlanId,
      transactionAmount: plan.priceCents / 100,
    });

    await rawDb.business.update({
      where: { id: session.businessId },
      data: {
        mpPreapprovalId: preapproval.id,
        planId: plan.id,
      },
    });

    return NextResponse.json({
      preapprovalId: preapproval.id,
      initPoint: preapproval.init_point ?? null,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
