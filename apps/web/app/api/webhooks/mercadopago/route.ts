import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import {
  getMpAuthorizedPayment,
  getMpPreapproval,
  verifyMercadoPagoSignature,
} from "@/lib/mercadopago";

export async function POST(req: Request) {
  const secret = process.env.MP_WEBHOOK_SECRET ?? "";
  const xSignature = req.headers.get("x-signature");
  const xRequestId = req.headers.get("x-request-id");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const urlParams = new URL(req.url).searchParams;
  const dataId =
    String(
      (body?.data as { id?: string } | undefined)?.id ??
        urlParams.get("data.id") ??
        "",
    ).trim();
  const topic = String(body?.type ?? body?.action ?? urlParams.get("topic") ?? "unknown");
  const externalEventId = String(body?.id ?? `${topic}:${dataId}`);

  if (
    !verifyMercadoPagoSignature({
      xSignature,
      xRequestId,
      dataId,
      secret,
    })
  ) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  if (!dataId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const existingEvent = await rawDb.billingEvent.findUnique({
    where: { externalEventId },
    select: { id: true, processedAt: true },
  });

  if (existingEvent?.processedAt) {
    return NextResponse.json({ ok: true, deduplicated: true });
  }

  let businessId: string | null = null;

  try {
    if (topic.includes("preapproval")) {
      const preapproval = await getMpPreapproval(dataId);
      businessId = preapproval.external_reference ?? null;
      if (businessId) {
        const nextPeriodEnd = preapproval.next_payment_date
          ? new Date(preapproval.next_payment_date)
          : new Date(Date.now() + 30 * 24 * 60 * 60_000);

        if (preapproval.status === "authorized") {
          await rawDb.business.update({
            where: { id: businessId },
            data: {
              subscriptionStatus: "ACTIVE",
              currentPeriodEnd: nextPeriodEnd,
              gracePeriodEndsAt: null,
              cancelAtPeriodEnd: false,
            },
          });
        } else if (preapproval.status === "cancelled") {
          await rawDb.business.update({
            where: { id: businessId },
            data: {
              subscriptionStatus: "CANCELED",
              cancelAtPeriodEnd: true,
            },
          });
        } else if (preapproval.status === "paused") {
          await rawDb.business.update({
            where: { id: businessId },
            data: { subscriptionStatus: "SUSPENDED" },
          });
        }
      }
    } else if (topic.includes("payment")) {
      const payment = await getMpAuthorizedPayment(dataId);
      businessId = payment.external_reference ?? null;
      if (businessId && payment.status === "approved") {
        await rawDb.business.update({
          where: { id: businessId },
          data: {
            subscriptionStatus: "ACTIVE",
            gracePeriodEndsAt: null,
            cancelAtPeriodEnd: false,
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60_000),
          },
        });
      } else if (
        businessId &&
        (payment.status === "rejected" || payment.status === "cancelled")
      ) {
        const graceEnds = new Date(Date.now() + 5 * 24 * 60 * 60_000);
        const biz = await rawDb.business.update({
          where: { id: businessId },
          data: {
            subscriptionStatus: "PAST_DUE",
            gracePeriodEndsAt: graceEnds,
          },
          select: {
            id: true,
            name: true,
            members: {
              where: { role: "ADMIN", isActive: true },
              take: 1,
              select: { user: { select: { email: true } } },
            },
          },
        });
        const adminEmail = biz.members[0]?.user.email;
        if (adminEmail) {
          await enqueueEmail({
            businessId: biz.id,
            to: adminEmail,
            template: "billing_payment_failed",
            payload: { businessName: biz.name },
          }).catch(() => {});
        }
      }
    }

    await rawDb.billingEvent.upsert({
      where: { externalEventId },
      update: { processedAt: new Date(), businessId },
      create: {
        externalEventId,
        topic,
        resourceId: dataId,
        businessId,
        payload: (body ?? {}) as never,
        processedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao processar webhook Mercado Pago:", error);
    return NextResponse.json({ error: "Erro ao processar webhook" }, { status: 500 });
  }
}
