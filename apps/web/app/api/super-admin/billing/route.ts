import { NextResponse } from "next/server";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";

export async function GET() {
  try {
    await requireSuperAdmin();

    const [businesses, recentEvents] = await Promise.all([
      rawDb.business.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          slug: true,
          plan: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          gracePeriodEndsAt: true,
          cancelAtPeriodEnd: true,
          mpPreapprovalId: true,
        },
      }),
      rawDb.billingEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json({ businesses, recentEvents });
  } catch (error) {
    return handleSessionError(error);
  }
}
