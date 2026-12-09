import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { searchMpPreapprovals } from "@/lib/mercadopago";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { results } = await searchMpPreapprovals(0, 50);
  let reconciled = 0;

  for (const preapproval of results ?? []) {
    if (!preapproval.external_reference) continue;
    const statusMap: Record<string, "ACTIVE" | "CANCELED" | "SUSPENDED" | undefined> = {
      authorized: "ACTIVE",
      cancelled: "CANCELED",
      paused: "SUSPENDED",
    };
    const mappedStatus = statusMap[preapproval.status];
    if (!mappedStatus) continue;

    await rawDb.business
      .update({
        where: { id: preapproval.external_reference },
        data: {
          subscriptionStatus: mappedStatus,
          ...(preapproval.next_payment_date
            ? { currentPeriodEnd: new Date(preapproval.next_payment_date) }
            : {}),
        },
      })
      .catch(() => null);
    reconciled += 1;
  }

  return NextResponse.json({ reconciled });
}
