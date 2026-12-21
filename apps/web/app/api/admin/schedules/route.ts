import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { rawDb, scopedDb, withSerializableRetry } from "@/lib/db";
import { requireActiveBusinessById } from "@/lib/entitlements";
import { enqueueEmail } from "@/lib/mail";
import { can } from "@/lib/rbac";
import { findAppointmentsAffected } from "@/lib/schedule-conflicts";
import { updateScheduleSchema } from "@/lib/validations/booking";

const resolutionSchema = z.object({
  appointmentId: z.string().min(1),
  action: z.enum(["reschedule", "cancel"]),
  newStartsAt: z.string().datetime().optional(),
});

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "schedules")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const targetMemberId =
      session.role === "STAFF"
        ? session.memberId
        : searchParams.get("memberId") || session.memberId;

    const db = scopedDb(session.businessId);

    const [schedules, breaks, blockedDates] = await Promise.all([
      db.scheduleConfig.findMany({
        where: { memberId: targetMemberId },
        orderBy: { dayOfWeek: "asc" },
      }),
      db.break.findMany({
        where: { memberId: targetMemberId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      }),
      db.blockedDate.findMany({
        where: { memberId: targetMemberId },
        orderBy: { date: "asc" },
      }),
    ]);

    return NextResponse.json({
      memberId: targetMemberId,
      schedules,
      breaks,
      blockedDates: blockedDates.map((b) => ({
        ...b,
        date: b.date.toISOString().slice(0, 10),
      })),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function PUT(req: Request) {
  try {
    const session = await requireSession();
    await requireActiveBusinessById(session.businessId);
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "schedules")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const targetMemberId =
      session.role === "STAFF"
        ? session.memberId
        : (parsed.data.memberId ?? session.memberId);

    const resolutionsParsed = z
      .array(resolutionSchema)
      .safeParse((body as Record<string, unknown> | null)?.resolutions);
    const resolutions = resolutionsParsed.success ? resolutionsParsed.data : undefined;

    const conflicts = await findAppointmentsAffected({
      memberId: targetMemberId,
      businessId: session.businessId,
      dates: parsed.data.blockedDates.map((bd) => bd.date),
      schedules: parsed.data.schedules,
      breaks: parsed.data.breaks,
    });

    if (conflicts.length > 0) {
      const resolutionMap = new Map(
        (resolutions ?? []).map((r) => [r.appointmentId, r]),
      );
      const missingResolutions = conflicts.some((c) => !resolutionMap.has(c.id));
      if (!resolutions || missingResolutions) {
        return NextResponse.json(
          {
            error: "Existem agendamentos afetados por esta alteração.",
            conflicts,
          },
          { status: 409 },
        );
      }
    }

    const notifications: Array<{
      to: string;
      template: "appointment_rescheduled" | "appointment_canceled";
      payload: Record<string, unknown>;
    }> = [];

    await withSerializableRetry(() =>
      rawDb.$transaction(async (tx) => {
        const txDb = scopedDb(session.businessId, tx as never);

        if (conflicts.length > 0 && resolutions) {
          const conflictMap = new Map(conflicts.map((c) => [c.id, c]));

          for (const res of resolutions) {
            const conflict = conflictMap.get(res.appointmentId);
            if (!conflict) continue;

            if (res.action === "cancel") {
              await txDb.appointment.updateMany({
                where: { id: res.appointmentId, memberId: targetMemberId },
                data: { status: "CANCELED" },
              });
              if (conflict.clientEmail) {
                notifications.push({
                  to: conflict.clientEmail,
                  template: "appointment_canceled",
                  payload: {
                    clientName: conflict.clientName,
                    serviceName: conflict.serviceName,
                    businessName: session.businessName,
                    startsAt: conflict.startsAt,
                  },
                });
              }
            } else if (res.action === "reschedule") {
              if (!res.newStartsAt) {
                throw new Error("INVALID_RESCHEDULE_DATE");
              }
              const newStart = new Date(res.newStartsAt);
              if (Number.isNaN(newStart.getTime())) {
                throw new Error("INVALID_RESCHEDULE_DATE");
              }
              const newEnd = new Date(
                newStart.getTime() + conflict.durationMin * 60_000,
              );

              await tx.appointment.update({
                where: { id: res.appointmentId },
                data: {
                  startsAt: newStart,
                  endsAt: newEnd,
                },
              });

              if (conflict.clientEmail) {
                notifications.push({
                  to: conflict.clientEmail,
                  template: "appointment_rescheduled",
                  payload: {
                    clientName: conflict.clientName,
                    serviceName: conflict.serviceName,
                    businessName: session.businessName,
                    oldStartsAt: conflict.startsAt,
                    newStartsAt: newStart.toISOString(),
                  },
                });
              }
            }
          }
        }

        await txDb.scheduleConfig.deleteMany({
          where: { memberId: targetMemberId },
        });
        if (parsed.data.schedules.length > 0) {
          await txDb.scheduleConfig.createMany({
            data: parsed.data.schedules.map((s) => ({
              ...s,
              memberId: targetMemberId,
            })) as never,
          });
        }

        await txDb.break.deleteMany({
          where: { memberId: targetMemberId },
        });
        if (parsed.data.breaks.length > 0) {
          await txDb.break.createMany({
            data: parsed.data.breaks.map((b) => ({
              ...b,
              memberId: targetMemberId,
            })) as never,
          });
        }

        await txDb.blockedDate.deleteMany({
          where: { memberId: targetMemberId },
        });
        if (parsed.data.blockedDates.length > 0) {
          await txDb.blockedDate.createMany({
            data: parsed.data.blockedDates.map((bd) => ({
              date: new Date(`${bd.date}T00:00:00.000Z`),
              reason: bd.reason ?? null,
              memberId: targetMemberId,
            })) as never,
          });
        }
      }),
    );

    for (const item of notifications) {
      await enqueueEmail(item).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_RESCHEDULE_DATE") {
      return NextResponse.json(
        { error: "Nova data/hora de remarcação inválida." },
        { status: 400 },
      );
    }
    const pgCode =
      (error as { code?: string })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === "23P01") {
      return NextResponse.json(
        { error: "Conflito de horário ao remarcar agendamento." },
        { status: 409 },
      );
    }
    return handleSessionError(error);
  }
}
