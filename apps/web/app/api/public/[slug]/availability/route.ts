import { NextResponse } from "next/server";
import { calcularHorarios, zonedDateTimeToUtc } from "@/lib/availability";
import { rawDb, scopedDb } from "@/lib/db";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(req: Request, { params }: Params) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const durationMinutes = Number(searchParams.get("durationMinutes") ?? "30");
  const requestedMemberId = searchParams.get("memberId");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }

  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return NextResponse.json({ error: "Duração inválida" }, { status: 400 });
  }

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: { id: true, timezone: true },
  });

  if (!business) {
    return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
  }

  const db = scopedDb(business.id);

  let memberId = requestedMemberId;
  if (!memberId) {
    const defaultMember = await db.businessMember.findFirst({
      where: { isActive: true, canAcceptAppointments: true },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    memberId = defaultMember?.id ?? null;
  }

  if (!memberId) {
    return NextResponse.json({ slots: [] });
  }

  const dayStartUtc = zonedDateTimeToUtc(date, "00:00", business.timezone);
  const dayEndUtc = new Date(dayStartUtc.getTime() + 24 * 60 * 60_000);

  const [schedules, breaks, blockedDates, appointments] = await Promise.all([
    db.scheduleConfig.findMany({ where: { memberId } }),
    db.break.findMany({ where: { memberId } }),
    db.blockedDate.findMany({ where: { memberId } }),
    db.appointment.findMany({
      where: {
        memberId,
        startsAt: { lt: dayEndUtc },
        endsAt: { gt: dayStartUtc },
      },
      select: { startsAt: true, endsAt: true, status: true },
    }),
  ]);

  const slots = calcularHorarios({
    date,
    durationMinutes,
    timezone: business.timezone,
    schedules,
    breaks,
    blockedDates: blockedDates.map((b) => b.date.toISOString().slice(0, 10)),
    existingAppointments: appointments,
  });

  return NextResponse.json({ date, memberId, slots });
}
