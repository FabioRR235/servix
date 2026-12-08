import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";

function signOptOut(clientId: string): string {
  const secret = process.env.AUTH_SECRET || "dev-optout-secret";
  return createHmac("sha256", secret).update(clientId).digest("hex");
}

export function verifyOptOutSignature(clientId: string, sig: string): boolean {
  const expected = Buffer.from(signOptOut(clientId), "hex");
  const received = Buffer.from(sig, "hex");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60_000);
  const in25h = new Date(now.getTime() + 25 * 60 * 60_000);

  const upcoming = await rawDb.appointment.findMany({
    where: {
      status: { in: ["CONFIRMED", "PENDING"] },
      startsAt: { gte: in24h, lt: in25h },
      client: {
        remindersOptOut: false,
        email: { not: null },
      },
    },
    include: {
      business: { select: { id: true, name: true, slug: true, timezone: true } },
      client: { select: { id: true, email: true } },
    },
  });

  const appUrl = (
    process.env.APP_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  let queued = 0;
  for (const appt of upcoming) {
    if (!appt.client.email) continue;
    const dateLabel = new Intl.DateTimeFormat("pt-BR", {
      timeZone: appt.business.timezone,
      dateStyle: "short",
      timeStyle: "short",
    }).format(appt.startsAt);

    const sig = signOptOut(appt.client.id);
    const optOutUrl = `${appUrl}/api/public/${appt.business.slug}/reminders-opt-out?clientId=${encodeURIComponent(appt.client.id)}&sig=${sig}`;

    await enqueueEmail({
      businessId: appt.business.id,
      to: appt.client.email,
      template: "appointment_reminder",
      payload: {
        businessName: appt.business.name,
        dateLabel,
        optOutUrl,
      },
    }).catch(() => {});
    queued += 1;
  }

  return NextResponse.json({ queued });
}
