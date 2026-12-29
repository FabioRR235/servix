import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { evaluateCustomerCancellation } from "@/lib/cancellation-policy";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { toMoneyNumber } from "@/lib/money";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:manage:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Muitas tentativas." }, { status: 429 });
  }

  const { slug } = await params;
  const token = new URL(req.url).searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json({ error: "Token obrigatório" }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const appointment = await rawDb.appointment.findFirst({
    where: {
      manageTokenHash: tokenHash,
      business: { slug, isActive: true },
    },
    include: {
      business: { select: { name: true, slug: true, timezone: true } },
      member: { select: { user: { select: { name: true } } } },
      client: { select: { name: true } },
      services: true,
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Agendamento não encontrado ou link expirado." },
      { status: 404 },
    );
  }

  const cancellation = evaluateCustomerCancellation({
    status: appointment.status,
    startsAt: appointment.startsAt,
    timezone: appointment.business.timezone,
  });

  return NextResponse.json({
    id: appointment.id,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    status: appointment.status,
    canCancel: cancellation.canCancel,
    cancellationReason: cancellation.reason,
    cancellationMinHours: cancellation.minHours,
    businessName: appointment.business.name,
    businessSlug: appointment.business.slug,
    timezone: appointment.business.timezone,
    professionalName: appointment.member.user.name,
    clientName: appointment.client.name,
    services: appointment.services.map((s) => ({
      name: s.serviceName,
      price: toMoneyNumber(s.price),
      durationMinutes: s.durationMinutes,
    })),
  });
}

export async function DELETE(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`public:manage-cancel:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Muitas tentativas." }, { status: 429 });
  }

  const { slug } = await params;
  const token = new URL(req.url).searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json({ error: "Token obrigatório" }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const appointment = await rawDb.appointment.findFirst({
    where: {
      manageTokenHash: tokenHash,
      business: { slug, isActive: true },
    },
    include: {
      business: { select: { id: true, name: true, timezone: true } },
      client: { select: { email: true } },
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Agendamento não encontrado ou link expirado." },
      { status: 404 },
    );
  }

  const cancellation = evaluateCustomerCancellation({
    status: appointment.status,
    startsAt: appointment.startsAt,
    timezone: appointment.business.timezone,
  });

  if (!cancellation.canCancel) {
    return NextResponse.json(
      { error: cancellation.reason, code: cancellation.code },
      { status: 400 },
    );
  }

  await rawDb.appointment.update({
    where: { id: appointment.id },
    data: { status: "CANCELED" },
  });

  if (appointment.client.email) {
    const dateLabel = new Intl.DateTimeFormat("pt-BR", {
      timeZone: appointment.business.timezone,
      dateStyle: "short",
      timeStyle: "short",
    }).format(appointment.startsAt);

    await enqueueEmail({
      businessId: appointment.business.id,
      to: appointment.client.email,
      template: "appointment_canceled",
      payload: {
        businessName: appointment.business.name,
        dateLabel,
      },
    }).catch((err) => console.warn("Falha ao enfileirar cancelamento:", err));
  }

  return NextResponse.json({ ok: true, status: "CANCELED" });
}
