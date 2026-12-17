import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { calcularHorarios } from "@/lib/availability";
import { rawDb, scopedDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { can } from "@/lib/rbac";
import { toSaoPauloParts } from "@/lib/schedule-conflicts";

const rescheduleSchema = z.object({
  startsAt: z.string().datetime(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "appointments")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = rescheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const db = scopedDb(session.businessId);
    const existing = await db.appointment.findUnique({
      where: { id },
      select: {
        id: true,
        memberId: true,
        startsAt: true,
        endsAt: true,
        status: true,
        services: {
          select: {
            durationMinutes: true,
            service: { select: { name: true } },
          },
        },
        client: { select: { name: true, email: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Agendamento não encontrado" },
        { status: 404 },
      );
    }

    if (session.role === "STAFF" && existing.memberId !== session.memberId) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const newStart = new Date(parsed.data.startsAt);
    const sp = toSaoPauloParts(newStart);
    const hh = String(Math.floor(sp.minutes / 60)).padStart(2, "0");
    const mm = String(sp.minutes % 60).padStart(2, "0");
    const requestedSlot = `${hh}:${mm}`;

    const dayStart = new Date(`${sp.dateStr}T00:00:00-03:00`);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);

    const [schedules, breaks, blockedDates, dayAppointments] = await Promise.all([
      db.scheduleConfig.findMany({ where: { memberId: existing.memberId } }),
      db.break.findMany({ where: { memberId: existing.memberId } }),
      db.blockedDate.findMany({
        where: {
          memberId: existing.memberId,
          date: new Date(`${sp.dateStr}T00:00:00.000Z`),
        },
      }),
      db.appointment.findMany({
        where: {
          memberId: existing.memberId,
          id: { not: existing.id },
          status: { in: ["PENDING", "CONFIRMED"] },
          startsAt: { gte: dayStart, lt: dayEnd },
        },
        select: { startsAt: true, endsAt: true, status: true },
      }),
    ]);

    const durationMin =
      existing.services.reduce((sum, s) => sum + s.durationMinutes, 0) ||
      Math.max(15, Math.round((existing.endsAt.getTime() - existing.startsAt.getTime()) / 60_000));
    const serviceName =
      existing.services.map((s) => s.service.name).join(", ") || "Serviço";

    const availableSlots = calcularHorarios({
      date: sp.dateStr,
      durationMinutes: durationMin,
      timezone: "America/Sao_Paulo",
      schedules,
      breaks,
      blockedDates: blockedDates.map((b) => b.date.toISOString().slice(0, 10)),
      existingAppointments: dayAppointments,
    });

    if (!availableSlots.includes(requestedSlot)) {
      return NextResponse.json(
        { error: "Horário indisponível para remarcação." },
        { status: 409 },
      );
    }

    const newEnd = new Date(newStart.getTime() + durationMin * 60_000);

    const updated = await rawDb.appointment.update({
      where: { id: existing.id },
      data: {
        startsAt: newStart,
        endsAt: newEnd,
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        status: true,
      },
    });

    if (existing.client.email) {
      await enqueueEmail({
        to: existing.client.email,
        template: "appointment_rescheduled",
        payload: {
          clientName: existing.client.name,
          serviceName,
          businessName: session.businessName,
          oldStartsAt: existing.startsAt.toISOString(),
          newStartsAt: newStart.toISOString(),
        },
      }).catch(() => {});
    }

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    const pgCode =
      (error as { code?: string })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === "23P01") {
      return NextResponse.json(
        { error: "Horário já ocupado por outro agendamento." },
        { status: 409 },
      );
    }
    return handleSessionError(error);
  }
}
