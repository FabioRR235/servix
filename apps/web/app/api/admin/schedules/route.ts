import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb, scopedDb } from "@/lib/db";
import { can } from "@/lib/rbac";
import { updateScheduleSchema } from "@/lib/validations/booking";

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
    if (!can(session.role, "update", "schedules")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(parsed.error.flatten(), { status: 400 });
    }

    const targetMemberId = parsed.data.memberId ?? session.memberId;

    await rawDb.$transaction(async (tx) => {
      const txDb = scopedDb(session.businessId, tx as never);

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
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleSessionError(error);
  }
}
