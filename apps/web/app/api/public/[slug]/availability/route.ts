import { NextResponse } from "next/server";
import {
  calcularDuracaoTotal,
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
    durationMinutes = calcularDuracaoTotal(services);
  }

  let eligibleMembers: Array<{
    id: string;
    memberServices: Array<{ serviceId: string }>;
  }> = [];

  if (requestedMemberId) {
    const member = await db.businessMember.findFirst({
      where: { id: requestedMemberId, isActive: true, canAcceptAppointments: true },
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
    eligibleMembers = [member];
  } else {
    eligibleMembers = await db.businessMember.findMany({
      where: { isActive: true, canAcceptAppointments: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        memberServices: { select: { serviceId: true } },
      },
    });
  }

  if (serviceIdsParam.length > 0) {
    eligibleMembers = eligibleMembers.filter((member) => {
      if (member.memberServices.length === 0) return true;
      const supported = new Set(member.memberServices.map((ms) => ms.serviceId));
      return serviceIdsParam.every((sid) => supported.has(sid));
    });
  }

  if (eligibleMembers.length === 0) {
    return NextResponse.json({
      date,
      memberId: requestedMemberId ?? null,
      slots: [],
    });
  }

  const eligibleMemberIds = eligibleMembers.map((m) => m.id);
  const dayStartUtc = zonedDateTimeToUtc(date, "00:00", business.timezone);
  const dayEndUtc = new Date(dayStartUtc.getTime() + 24 * 60 * 60_000);

  const [schedules, breaks, blockedDates, appointments] = await Promise.all([
    db.scheduleConfig.findMany({ where: { memberId: { in: eligibleMemberIds } } }),
    db.break.findMany({ where: { memberId: { in: eligibleMemberIds } } }),
    db.blockedDate.findMany({ where: { memberId: { in: eligibleMemberIds } } }),
    db.appointment.findMany({
      where: {
        memberId: { in: eligibleMemberIds },
        startsAt: { lt: dayEndUtc },
        endsAt: { gt: dayStartUtc },
      },
      select: {
        memberId: true,
        startsAt: true,
        endsAt: true,
        status: true,
        pendingExpiresAt: true,
      },
    }),
  ]);

  const availableSlots = new Set<string>();

  for (const member of eligibleMembers) {
    const memberSchedules = schedules.filter((s) => s.memberId === member.id);
    const memberBreaks = breaks.filter((b) => b.memberId === member.id);
    const memberBlockedDates = blockedDates
      .filter((b) => b.memberId === member.id)
      .map((b) => b.date.toISOString().slice(0, 10));
    const memberAppointments = appointments.filter((a) => a.memberId === member.id);

    const memberSlots = calcularHorarios({
      date,
      durationMinutes,
      timezone: business.timezone,
      schedules: memberSchedules,
      breaks: memberBreaks,
      blockedDates: memberBlockedDates,
      existingAppointments: memberAppointments,
    });

    for (const slot of memberSlots) {
      availableSlots.add(slot);
    }
  }

  const slots = Array.from(availableSlots).sort();

  return NextResponse.json({
    date,
    memberId: requestedMemberId ?? null,
    slots,
  });
}
