import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { cancelMpPreapproval } from "@/lib/mercadopago";

export async function POST() {
  try {
    const session = await requireSession(["ADMIN"]);
    const business = await rawDb.business.findUnique({
      where: { id: session.businessId },
      select: { id: true, name: true, mpPreapprovalId: true },
    });

    if (!business?.mpPreapprovalId) {
      return NextResponse.json(
        { error: "Nenhuma assinatura ativa no Mercado Pago para cancelar." },
        { status: 400 },
      );
    }

    await cancelMpPreapproval(business.mpPreapprovalId);

    await rawDb.business.update({
      where: { id: business.id },
      data: {
        subscriptionStatus: "CANCELED",
        cancelAtPeriodEnd: true,
      },
    });

    await enqueueEmail({
      businessId: business.id,
      to: session.email,
      template: "billing_subscription_canceled",
      payload: { businessName: business.name },
    }).catch((err) => console.warn("Falha ao enfileirar cancelamento:", err));

    return NextResponse.json({ ok: true, subscriptionStatus: "CANCELED" });
  } catch (error) {
    return handleSessionError(error);
  }
}
