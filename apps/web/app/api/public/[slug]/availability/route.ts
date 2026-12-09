import { NextResponse } from "next/server";
import {
  calcularHorarios,
  isValidCalendarDate,
  isWithinBookingWindow,
  zonedDateTimeToUtc,
} from "@/lib/availability";
import { rawDb, scopedDb } from "@/lib/db";
import { loadBusinessEntitlements } from "@/lib/entitlements";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:availability:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas consultas. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const requestedMemberId = searchParams.get("memberId");
  const serviceIdsParam = searchParams.getAll("serviceIds").flatMap((v) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

  if (!date || !isValidCalendarDate(date)) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: {
      id: true,
      timezone: true,
      isActive: true,
      plan: true,
      planId: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
    },
  });

  if (!business || !business.isActive) {
    return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
  }

  const entitlements = await loadBusinessEntitlements(business);
  if (!entitlements.canAcceptPublicBookings) {
    return NextResponse.json(
      { error: "Agendamento online pausado para este negócio." },
      { status: 403 },
    );
  }

  if (!isWithinBookingWindow(date, business.timezone, 90)) {
    return NextResponse.json(
      { error: "Data fora da janela permitida para agendamento." },
      { status: 400 },
    );
  }

  const db = scopedDb(business.id);

  let durationMinutes = 30;
  if (serviceIdsParam.length > 0) {
    const uniqueIds = Array.from(new Set(serviceIdsParam));
    const services = await db.service.findMany({
      where: { id: { in: uniqueIds }, isActive: true },
      select: { id: true, durationMinutes: true },
    });
    if (services.length !== uniqueIds.length) {
      return NextResponse.json(
        { error: "Um ou mais serviços não estão disponíveis." },
        { status: 400 },
      );
    }
    durationMinutes = services.reduce((sum, s) => sum + s.durationMinutes, 0);
  }

  let memberId = requestedMemberId;
  if (memberId) {
    const member = await db.businessMember.findFirst({
      where: { id: memberId, isActive: true, canAcceptAppointments: true },
      select: {
        id: true,
        memberServices: { select: { serviceId: true } },
      },
    });
    if (!member) {
      return NextResponse.json(
        { error: "Profissional indisponível." },
        { status: 400 },
      );
    }
    if (serviceIdsParam.length > 0 && member.memberServices.length > 0) {
      const supported = new Set(member.memberServices.map((ms) => ms.serviceId));
      const servesAll = serviceIdsParam.every((sid) => supported.has(sid));
      if (!servesAll) {
        return NextResponse.json({ date, memberId, slots: [] });
      }
    }
  } else {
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
      select: { startsAt: true, endsAt: true, status: true, pendingExpiresAt: true },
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
