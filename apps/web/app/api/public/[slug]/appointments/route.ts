import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  calcularHorarios,
  isValidCalendarDate,
  isWithinBookingWindow,
  zonedDateTimeToUtc,
} from "@/lib/availability";
import { verifyTurnstileToken } from "@/lib/captcha";
import { rawDb, scopedDb, withSerializableRetry } from "@/lib/db";
import {
  assertMonthlyAppointmentQuota,
  loadBusinessEntitlements,
} from "@/lib/entitlements";
import { enqueueEmail } from "@/lib/mail";
import { toMoneyNumber } from "@/lib/money";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createPublicBookingSchema } from "@/lib/validations/booking";

type Params = {
  params: Promise<{ slug: string }>;
};

const PENDING_TTL_MINUTES = 15;

export async function POST(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para confirmar o agendamento." },
      { status: 401 },
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:booking:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas de agendamento. Aguarde um momento." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { slug } = await params;
  const body = await req.json().catch(() => null);
  const parsed = createPublicBookingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const captchaOk = await verifyTurnstileToken(parsed.data.captchaToken, ip);
  if (!captchaOk) {
    return NextResponse.json(
      { error: "Falha na verificação anti-bot (captcha)." },
      { status: 400 },
    );
  }

  if (!isValidCalendarDate(parsed.data.date)) {
    return NextResponse.json({ error: "Data inválida." }, { status: 400 });
  }

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      timezone: true,
      mode: true,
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
  await assertMonthlyAppointmentQuota(business.id, entitlements);

  if (!isWithinBookingWindow(parsed.data.date, business.timezone, 90)) {
    return NextResponse.json(
      { error: "Data fora da janela permitida para agendamento." },
      { status: 400 },
    );
  }

  const { clientName, clientPhone, clientEmail, serviceIds, date, time, memberId, notes } =
    parsed.data;

  const uniqueServiceIds = Array.from(new Set(serviceIds));
  const rawManageToken = randomBytes(24).toString("hex");
  const manageTokenHash = createHash("sha256").update(rawManageToken).digest("hex");
  const pendingExpiresAt = new Date(Date.now() + PENDING_TTL_MINUTES * 60_000);

  try {
    const created = await withSerializableRetry(() =>
      rawDb.$transaction(
        async (tx) => {
          const txDb = scopedDb(business.id, tx as never);

          const services = await txDb.service.findMany({
            where: { id: { in: uniqueServiceIds }, isActive: true },
          });

          if (services.length !== uniqueServiceIds.length) {
            throw new Error("SERVICE_NOT_FOUND");
          }

          const totalDuration = services.reduce(
            (sum, s) => sum + s.durationMinutes,
            0,
          );

          let targetMemberId = memberId;
          if (targetMemberId) {
            const member = await txDb.businessMember.findFirst({
              where: {
                id: targetMemberId,
                isActive: true,
                canAcceptAppointments: true,
              },
              select: {
                id: true,
                memberServices: { select: { serviceId: true } },
              },
            });
            if (!member) {
              throw new Error("NO_MEMBER_AVAILABLE");
            }
            if (member.memberServices.length > 0) {
              const supported = new Set(member.memberServices.map((ms) => ms.serviceId));
              if (!uniqueServiceIds.every((sid) => supported.has(sid))) {
                throw new Error("MEMBER_DOES_NOT_SERVE");
              }
            }
          } else {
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
              select: {
                startsAt: true,
                endsAt: true,
                status: true,
                pendingExpiresAt: true,
              },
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

          const now = new Date();
          const conflict = await txDb.appointment.findFirst({
            where: {
              memberId: targetMemberId,
              status: { notIn: ["CANCELED", "NO_SHOW"] },
              OR: [
                { status: { not: "PENDING" } },
                { pendingExpiresAt: null },
                { pendingExpiresAt: { gt: now } },
              ],
              startsAt: { lt: endsAt },
              endsAt: { gt: startsAt },
            },
            select: { id: true },
          });

          if (conflict) {
            throw new Error("SLOT_CONFLICT");
          }

          const normalizedPhone = clientPhone;
          const sessionUserId = session.user.id;
          const sessionName = session.user.name?.trim() || clientName;
          const sessionEmail = session.user.email?.toLowerCase() || null;

          let client = await txDb.client.findFirst({
            where: {
              userId: sessionUserId,
            },
          });

          if (!client) {
            const clientByPhone = await txDb.client.findUnique({
              where: {
                businessId_phone: {
                  businessId: business.id,
                  phone: normalizedPhone,
                },
              },
            });

            if (clientByPhone && !clientByPhone.userId) {
              client = await txDb.client.update({
                where: { id: clientByPhone.id },
                data: {
                  userId: sessionUserId,
                  email: clientByPhone.email ?? sessionEmail,
                },
              });
            } else if (!clientByPhone) {
              client = await txDb.client.create({
                data: {
                  userId: sessionUserId,
                  name: sessionName,
                  phone: normalizedPhone,
                  email: sessionEmail,
                } as never,
              });
            } else {
              throw new Error("PHONE_ALREADY_LINKED");
            }
          }

          const appointment = await txDb.appointment.create({
            data: {
              clientId: client.id,
              memberId: targetMemberId,
              startsAt,
              endsAt,
              status: "PENDING",
              pendingExpiresAt,
              paymentStatus: "PENDING",
              reviewToken: randomUUID(),
              manageTokenHash,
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
            manageToken: rawManageToken,
            memberId: appointment.memberId,
            totalPrice: services.reduce((sum, s) => sum + toMoneyNumber(s.price), 0),
            totalDuration,
            serviceNames: services.map((s) => s.name),
            notifyEmail: clientEmail || client.email || null,
          };
        },
        { isolationLevel: "Serializable" },
      ),
    );

    if (created.notifyEmail) {
      const appUrl = (
        process.env.APP_URL ||
        process.env.AUTH_URL ||
        "http://localhost:3000"
      ).replace(/\/+$/, "");
      await enqueueEmail({
        businessId: business.id,
        to: created.notifyEmail,
        template: "appointment_confirmation",
        payload: {
          businessName: business.name,
          dateLabel: `${date} às ${time}`,
          servicesLabel: created.serviceNames.join(", "),
          magicUrl: `${appUrl}/b/${business.slug}/agendamento/${rawManageToken}`,
          status: "PENDING",
          expiresInMinutes: PENDING_TTL_MINUTES,
        },
      }).catch((err) => console.warn("Falha ao enfileirar confirmação:", err));
    }

    const { serviceNames: _sn, notifyEmail: _ne, ...responsePayload } = created;
    return NextResponse.json(responsePayload, { status: 201 });
  } catch (error) {
    const errCode =
      typeof error === "object" && error !== null && "code" in error
        ? (error as { code?: string }).code
        : undefined;
    if (errCode === "P2034" || errCode === "23P01") {
      return NextResponse.json(
        { error: "Este horário não está mais disponível." },
        { status: 409 },
      );
    }

    if (error instanceof Error) {
      if (error.message === "SERVICE_NOT_FOUND") {
        return NextResponse.json(
          { error: "Um ou mais serviços não estão disponíveis." },
          { status: 400 },
        );
      }
      if (
        error.message === "NO_MEMBER_AVAILABLE" ||
        error.message === "MEMBER_DOES_NOT_SERVE"
      ) {
        return NextResponse.json(
          { error: "Profissional indisponível para os serviços selecionados." },
          { status: 400 },
        );
      }
      if (error.message === "SLOT_UNAVAILABLE" || error.message === "SLOT_CONFLICT") {
        return NextResponse.json(
          { error: "Este horário não está mais disponível." },
          { status: 409 },
        );
      }
      if (error.message === "PHONE_ALREADY_LINKED") {
        return NextResponse.json(
          { error: "Este telefone já está vinculado a outra conta." },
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
