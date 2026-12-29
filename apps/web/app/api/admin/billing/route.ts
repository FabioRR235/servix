import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { loadBusinessEntitlements } from "@/lib/entitlements";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    const [entitlements, plans, business] = await Promise.all([
      loadBusinessEntitlements(session.business),
      rawDb.plan.findMany({
        where: { isActive: true, code: { not: "FREE" } },
        orderBy: { priceCents: "asc" },
      }),
      rawDb.business.findUnique({
        where: { id: session.businessId },
        select: {
          plan: true,
          planId: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
          gracePeriodEndsAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      business,
      entitlements,
      plans,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
