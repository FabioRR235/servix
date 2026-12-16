import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { can } from "@/lib/rbac";
import { findAppointmentsAffected } from "@/lib/schedule-conflicts";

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

    const datesParam = searchParams.get("dates");
    const dates = datesParam
      ? datesParam
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : undefined;

    const dayOfWeekParam = searchParams.get("dayOfWeek");
    const isOpenParam = searchParams.get("isOpen");
    const openTime = searchParams.get("openTime");
    const closeTime = searchParams.get("closeTime");

    const schedules =
      dayOfWeekParam !== null && openTime && closeTime
        ? [
            {
              dayOfWeek: Number(dayOfWeekParam),
              isOpen: isOpenParam !== "false",
              openTime,
              closeTime,
            },
          ]
        : undefined;

    const conflicts = await findAppointmentsAffected({
      memberId: targetMemberId,
      businessId: session.businessId,
      dates,
      schedules,
    });

    return NextResponse.json({ conflicts });
  } catch (error) {
    return handleSessionError(error);
  }
}
