import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { scopedDb } from "@/lib/db";
import { can } from "@/lib/rbac";

export async function GET() {
  try {
    const session = await requireSession();
    if (!can(session.role, "read", "reviews")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const db = scopedDb(session.businessId);
    const reviews = await db.review.findMany({
      where: session.role === "STAFF" ? { memberId: session.memberId } : undefined,
      include: {
        client: { select: { id: true, name: true } },
        member: { include: { user: { select: { name: true } } } },
        appointment: {
          select: {
            startsAt: true,
            services: { select: { serviceName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const total = reviews.length;
    const averageRating =
      total > 0
        ? Math.round(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / total) * 10,
          ) / 10
        : 0;

    return NextResponse.json({
      averageRating,
      totalReviews: total,
      reviews,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
