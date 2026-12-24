import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { searchMpPreapprovals } from "@/lib/mercadopago";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const PAGE_SIZE = 50;
  const MAX_PAGES = 100;
  let offset = 0;
  let reconciled = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { results } = await searchMpPreapprovals(offset, PAGE_SIZE);
    const items = results ?? [];
    if (items.length === 0) break;

    for (const preapproval of items) {
      if (!preapproval.external_reference) continue;
      const statusMap: Record<string, "ACTIVE" | "CANCELED" | "SUSPENDED" | undefined> = {
        authorized: "ACTIVE",
        cancelled: "CANCELED",
        paused: "SUSPENDED",
      };
      const mappedStatus = statusMap[preapproval.status];
      if (!mappedStatus) continue;

      const matchedPlan =
        mappedStatus === "ACTIVE" && preapproval.preapproval_plan_id
          ? await rawDb.plan.findFirst({
              where: { mpPlanId: preapproval.preapproval_plan_id },
              select: { id: true, code: true },
            })
          : null;

      await rawDb.business
        .update({
          where: { id: preapproval.external_reference },
          data: {
            subscriptionStatus: mappedStatus,
            ...(mappedStatus === "ACTIVE"
              ? {
                  mpPreapprovalId: preapproval.id,
                  gracePeriodEndsAt: null,
                  cancelAtPeriodEnd: false,
                  ...(matchedPlan
                    ? { plan: matchedPlan.code, planId: matchedPlan.id }
                    : {}),
                }
              : {}),
            ...(mappedStatus === "CANCELED" ? { cancelAtPeriodEnd: true } : {}),
            ...(preapproval.next_payment_date
              ? { currentPeriodEnd: new Date(preapproval.next_payment_date) }
              : {}),
          },
        })
        .catch(() => null);
      reconciled += 1;
    }

    if (items.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return NextResponse.json({ reconciled });
}
