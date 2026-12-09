import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const result = await rawDb.appointment.updateMany({
    where: {
      status: "PENDING",
      pendingExpiresAt: { lt: new Date() },
    },
    data: {
      status: "CANCELED",
    },
  });

  return NextResponse.json({ canceledCount: result.count });
}
