import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import {
  getMpAuthorizedPayment,
  getMpPreapproval,
  verifyMercadoPagoSignature,
} from "@/lib/mercadopago";

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

export async function POST(req: Request) {
  const secret = process.env.MP_WEBHOOK_SECRET ?? "";
  const xSignature = req.headers.get("x-signature");
  const xRequestId = req.headers.get("x-request-id");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const urlParams = new URL(req.url).searchParams;
  const dataId = String(
    (body?.data as { id?: string } | undefined)?.id ??
      urlParams.get("data.id") ??
      "",
  ).trim();
  const topic = String(
    body?.type ?? body?.action ?? urlParams.get("topic") ?? "unknown",
  );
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
  let paymentFailedEmail: { businessId: string; to: string; businessName: string } | null =
    null;

  try {
    const normalizedTopic = topic.toLowerCase();
    const isAuthorizedPayment =
      normalizedTopic.includes("authorized_payment") ||
      normalizedTopic.includes("subscription_authorized_payment");
    const isPreapproval =
      !isAuthorizedPayment &&
      (normalizedTopic.includes("preapproval") ||
        normalizedTopic.includes("subscription_preapproval"));
    const isPayment = !isPreapproval && normalizedTopic.includes("payment");

    if (isPreapproval) {
      const preapproval = await getMpPreapproval(dataId);
      businessId = preapproval.external_reference ?? null;

      const matchedPlan = preapproval.preapproval_plan_id
        ? await rawDb.plan.findFirst({
            where: { mpPlanId: preapproval.preapproval_plan_id },
            select: { id: true, code: true },
          })
        : null;

      const nextPeriodEnd = preapproval.next_payment_date
        ? new Date(preapproval.next_payment_date)
        : new Date(Date.now() + 30 * 24 * 60 * 60_000);

      await rawDb.$transaction(async (tx) => {
        const already = await tx.billingEvent.findUnique({
          where: { externalEventId },
          select: { processedAt: true },
        });
        if (already?.processedAt) return;

        if (businessId) {
          const currentBiz = await tx.business.findUnique({
            where: { id: businessId },
            select: { mpPreapprovalId: true, subscriptionStatus: true },
          });

          const isStalePreapproval =
            currentBiz !== null &&
            currentBiz.mpPreapprovalId !== null &&
            currentBiz.mpPreapprovalId !== preapproval.id &&
            currentBiz.subscriptionStatus === "ACTIVE" &&
            (preapproval.status === "cancelled" || preapproval.status === "paused");

          if (!isStalePreapproval) {
            if (preapproval.status === "authorized") {
              await tx.business.update({
                where: { id: businessId },
                data: {
                  subscriptionStatus: "ACTIVE",
                  mpPreapprovalId: preapproval.id,
                  currentPeriodEnd: nextPeriodEnd,
                  gracePeriodEndsAt: null,
                  cancelAtPeriodEnd: false,
                  ...(matchedPlan
                    ? { plan: matchedPlan.code, planId: matchedPlan.id }
                    : {}),
                },
              });
            } else if (preapproval.status === "cancelled") {
              await tx.business.update({
                where: { id: businessId },
                data: {
                  subscriptionStatus: "CANCELED",
                  cancelAtPeriodEnd: true,
                },
              });
            } else if (preapproval.status === "paused") {
              await tx.business.update({
                where: { id: businessId },
                data: { subscriptionStatus: "SUSPENDED" },
              });
            }
          }
        }

        await tx.billingEvent.upsert({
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
      });
    } else if (isAuthorizedPayment || isPayment) {
      const payment = await getMpAuthorizedPayment(dataId);
      businessId = payment.external_reference ?? null;

      await rawDb.$transaction(async (tx) => {
        const already = await tx.billingEvent.findUnique({
          where: { externalEventId },
          select: { processedAt: true },
        });
        if (already?.processedAt) return;

        if (businessId && payment.status === "approved") {
          await tx.business.update({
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
          const biz = await tx.business.update({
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
            paymentFailedEmail = {
              businessId: biz.id,
              to: adminEmail,
              businessName: biz.name,
            };
          }
        }

        await tx.billingEvent.upsert({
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
      });

      if (paymentFailedEmail) {
        const emailData = paymentFailedEmail as {
          businessId: string;
          to: string;
          businessName: string;
        };
        await enqueueEmail({
          businessId: emailData.businessId,
          to: emailData.to,
          template: "billing_payment_failed",
          payload: { businessName: emailData.businessName },
        }).catch(() => {});
      }
    } else {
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
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }
    console.error("Erro ao processar webhook Mercado Pago:", error);
    return NextResponse.json({ error: "Erro ao processar webhook" }, { status: 500 });
  }
}
