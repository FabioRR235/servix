import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { calcularHorarios, zonedDateTimeToUtc } from "@/lib/availability";
import { rawDb, scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";
import { createPublicBookingSchema } from "@/lib/validations/booking";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function POST(req: Request, { params }: Params) {
  const { slug } = await params;
  const body = await req.json().catch(() => null);
  const parsed = createPublicBookingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: { id: true, timezone: true, mode: true },
  });

  if (!business) {
    return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
  }

  const { clientName, clientPhone, clientEmail, serviceIds, date, time, memberId, notes } =
    parsed.data;

  try {
    const created = await rawDb.$transaction(
      async (tx) => {
        const txDb = scopedDb(business.id, tx as never);

        const services = await txDb.service.findMany({
          where: { id: { in: serviceIds }, isActive: true },
        });

        if (services.length !== serviceIds.length) {
          throw new Error("SERVICE_NOT_FOUND");
        }

        const totalDuration = services.reduce(
          (sum, s) => sum + s.durationMinutes,
          0,
        );

        let targetMemberId = memberId;
        if (!targetMemberId) {
          const defaultMember = await txDb.businessMember.findFirst({
            where: { isActive: true, canAcceptAppointments: true },
            orderBy: { createdAt: "asc" },
            select: { id: true },
          });
          if (!defaultMember) {
            throw new Error("NO_MEMBER_AVAILABLE");
          }
          targetMemberId = defaultMember.id;
        }

        const startsAt = zonedDateTimeToUtc(date, time, business.timezone);
        const endsAt = new Date(startsAt.getTime() + totalDuration * 60_000);
        const dayStartUtc = zonedDateTimeToUtc(date, "00:00", business.timezone);
        const dayEndUtc = new Date(dayStartUtc.getTime() + 24 * 60 * 60_000);

        const [schedules, breaks, blockedDates, dayAppointments] = await Promise.all([
          txDb.scheduleConfig.findMany({ where: { memberId: targetMemberId } }),
          txDb.break.findMany({ where: { memberId: targetMemberId } }),
          txDb.blockedDate.findMany({ where: { memberId: targetMemberId } }),
          txDb.appointment.findMany({
            where: {
              memberId: targetMemberId,
              startsAt: { lt: dayEndUtc },
              endsAt: { gt: dayStartUtc },
            },
            select: { startsAt: true, endsAt: true, status: true },
          }),
        ]);

        const availableSlots = calcularHorarios({
          date,
          durationMinutes: totalDuration,
          timezone: business.timezone,
          schedules,
          breaks,
          blockedDates: blockedDates.map((b) => b.date.toISOString().slice(0, 10)),
          existingAppointments: dayAppointments,
        });

        if (!availableSlots.includes(time)) {
          throw new Error("SLOT_UNAVAILABLE");
        }

        const conflict = await txDb.appointment.findFirst({
          where: {
            memberId: targetMemberId,
            status: { notIn: ["CANCELED", "NO_SHOW"] },
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
          },
          select: { id: true },
        });

        if (conflict) {
          throw new Error("SLOT_CONFLICT");
        }

        const normalizedPhone = clientPhone.replace(/\D/g, "") || clientPhone;
        const client = await txDb.client.upsert({
          where: {
            businessId_phone: {
              businessId: business.id,
              phone: normalizedPhone,
            },
          },
          update: {
            name: clientName,
            email: clientEmail || undefined,
          },
          create: {
            name: clientName,
            phone: normalizedPhone,
            email: clientEmail || null,
          } as never,
        });

        const appointment = await txDb.appointment.create({
          data: {
            clientId: client.id,
            memberId: targetMemberId,
            startsAt,
            endsAt,
            status: "PENDING",
            paymentStatus: "PENDING",
            reviewToken: randomUUID(),
            notes: notes ?? null,
          } as never,
        });

        await txDb.appointmentService.createMany({
          data: services.map((s) => ({
            appointmentId: appointment.id,
            serviceId: s.id,
            serviceName: s.name,
            price: toMoneyNumber(s.price),
            durationMinutes: s.durationMinutes,
          })) as never,
        });

        return {
          id: appointment.id,
          startsAt: appointment.startsAt,
          endsAt: appointment.endsAt,
          status: appointment.status,
          reviewToken: appointment.reviewToken,
          memberId: appointment.memberId,
          totalPrice: services.reduce((sum, s) => sum + toMoneyNumber(s.price), 0),
          totalDuration,
        };
      },
      { isolationLevel: "Serializable" },
    );

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SERVICE_NOT_FOUND") {
        return NextResponse.json(
          { error: "Um ou mais serviços não estão disponíveis." },
          { status: 400 },
        );
      }
      if (error.message === "NO_MEMBER_AVAILABLE") {
        return NextResponse.json(
          { error: "Nenhum profissional disponível." },
          { status: 400 },
        );
      }
      if (error.message === "SLOT_UNAVAILABLE" || error.message === "SLOT_CONFLICT") {
        return NextResponse.json(
          { error: "Este horário não está mais disponível." },
          { status: 409 },
        );
      }
    }
    console.error("Erro ao criar agendamento público:", error);
    return NextResponse.json(
      { error: "Erro ao criar agendamento" },
      { status: 500 },
    );
  }
}
