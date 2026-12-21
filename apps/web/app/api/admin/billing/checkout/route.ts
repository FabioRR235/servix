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

    const business = await rawDb.business.findUnique({
      where: { id: session.businessId },
      select: {
        id: true,
        planId: true,
        subscriptionStatus: true,
        mpPreapprovalId: true,
      },
    });
    if (!business) {
      return NextResponse.json(
        { error: "Negócio não encontrado" },
        { status: 404 },
      );
    }

    if (business.mpPreapprovalId && business.subscriptionStatus === "ACTIVE") {
      return NextResponse.json(
        {
          error:
            "Já existe uma assinatura ativa para este estabelecimento. Cancele ou gerencie o plano atual antes de contratar outro.",
        },
        { status: 409 },
      );
    }

    if (
      business.mpPreapprovalId &&
      business.subscriptionStatus === "PAST_DUE" &&
      business.planId === plan.id
    ) {
      return NextResponse.json(
        {
          error:
            "Já existe uma assinatura pendente de pagamento para este plano. Regularize a cobrança anterior antes de criar uma nova.",
        },
        { status: 409 },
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
