import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { evaluateCustomerCancellation } from "@/lib/cancellation-policy";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";

type Params = {
  params: Promise<{ slug: string; id: string }>;
};

export async function POST(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { slug, id } = await params;

  const business = await rawDb.business.findUnique({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true, timezone: true },
  });

  if (!business) {
    return NextResponse.json({ error: "Estabelecimento não encontrado." }, { status: 404 });
  }

  const appointment = await rawDb.appointment.findUnique({
    where: { id },
    include: {
      client: { select: { userId: true, email: true } },
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
  }

  if (appointment.businessId !== business.id) {
    return NextResponse.json(
      { error: "Agendamento não pertence a este estabelecimento." },
      { status: 403 },
    );
  }

  if (appointment.client.userId !== session.user.id) {
    return NextResponse.json(
      { error: "Você não tem permissão para cancelar este agendamento." },
      { status: 403 },
    );
  }

  const cancellation = evaluateCustomerCancellation({
    status: appointment.status,
    startsAt: appointment.startsAt,
    timezone: business.timezone,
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

  const recipientEmail = appointment.client.email || session.user.email;
  if (recipientEmail) {
    const dateLabel = new Intl.DateTimeFormat("pt-BR", {
      timeZone: business.timezone || "America/Sao_Paulo",
      dateStyle: "short",
      timeStyle: "short",
    }).format(appointment.startsAt);

    await enqueueEmail({
      businessId: business.id,
      to: recipientEmail,
      template: "appointment_canceled",
      payload: {
        businessName: business.name,
        dateLabel,
      },
    }).catch((err) => console.warn("Falha ao enfileirar cancelamento:", err));
  }

  return NextResponse.json({ ok: true, id: appointment.id, status: "CANCELED" });
}
