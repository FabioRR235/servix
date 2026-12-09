import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const now = new Date();

  const [downgradedTrials, suspendedPastDue, downgradedCanceled] = await Promise.all([
    rawDb.business.updateMany({
      where: {
        subscriptionStatus: "TRIAL",
        trialEndsAt: { lte: now },
      },
      data: {
        subscriptionStatus: "FREE",
        plan: "FREE",
        planId: null,
      },
    }),
    rawDb.business.updateMany({
      where: {
        subscriptionStatus: "PAST_DUE",
        gracePeriodEndsAt: { lte: now },
      },
      data: {
        subscriptionStatus: "SUSPENDED",
      },
    }),
    rawDb.business.updateMany({
      where: {
        subscriptionStatus: "CANCELED",
        currentPeriodEnd: { lte: now },
      },
      data: {
        subscriptionStatus: "FREE",
        plan: "FREE",
        planId: null,
      },
    }),
  ]);

  // Notify trials ending in <= 3 days
  const threeDaysAhead = new Date(now.getTime() + 3 * 24 * 60 * 60_000);
  const endingSoon = await rawDb.business.findMany({
    where: {
      subscriptionStatus: "TRIAL",
      trialEndsAt: { gt: now, lte: threeDaysAhead },
    },
    select: {
      id: true,
      name: true,
      trialEndsAt: true,
      members: {
        where: { role: "ADMIN", isActive: true },
        take: 1,
        select: { user: { select: { email: true } } },
      },
    },
  });

  for (const biz of endingSoon) {
    const email = biz.members[0]?.user.email;
    if (!email || !biz.trialEndsAt) continue;
    const daysLeft = Math.max(
      1,
      Math.ceil((biz.trialEndsAt.getTime() - now.getTime()) / (24 * 60 * 60_000)),
    );
    await enqueueEmail({
      businessId: biz.id,
      to: email,
      template: "billing_trial_ending",
      payload: { businessName: biz.name, daysLeft },
    }).catch((err) => console.warn("Falha ao enfileirar billing_trial_ending:", err));
  }

  return NextResponse.json({
    downgradedTrials: downgradedTrials.count,
    suspendedPastDue: suspendedPastDue.count,
    downgradedCanceled: downgradedCanceled.count,
    notifiedTrials: endingSoon.length,
  });
}
