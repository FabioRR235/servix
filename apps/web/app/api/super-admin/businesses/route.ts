import { NextResponse } from "next/server";
import { handleSessionError, requireSuperAdmin } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { resolveLogoUrl } from "@/lib/storage";

export async function GET() {
  try {
    await requireSuperAdmin();

    const [businesses, totalUsers, totalAppointments] = await Promise.all([
      rawDb.business.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          slug: true,
          logoKey: true,
          primaryColor: true,
          secondaryColor: true,
          accentColor: true,
          mode: true,
          isActive: true,
          plan: true,
          planRef: {
            select: {
              name: true,
              code: true,
            },
          },
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          createdAt: true,
          members: {
            where: { role: "ADMIN", isActive: true },
            take: 1,
            orderBy: { createdAt: "asc" },
            select: {
              user: {
                select: {
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          _count: {
            select: {
              members: true,
              services: true,
              clients: true,
              appointments: true,
            },
          },
        },
      }),
      rawDb.user.count({
        where: { isSuperAdmin: false },
      }),
      rawDb.appointment.count(),
    ]);

    const mapped = businesses.map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logoUrl: resolveLogoUrl(b.logoKey),
      primaryColor: b.primaryColor,
      secondaryColor: b.secondaryColor,
      accentColor: b.accentColor,
      mode: b.mode,
      isActive: b.isActive,
      plan:
        b.planRef?.name ??
        (b.subscriptionStatus === "TRIAL"
          ? "Trial"
          : b.plan === "FREE"
            ? "Sem plano"
            : b.plan),
      subscriptionStatus: b.subscriptionStatus,
      trialEndsAt: b.trialEndsAt,
      currentPeriodEnd: b.currentPeriodEnd,
      createdAt: b.createdAt,
      owner: b.members[0]?.user ?? null,
      counts: b._count,
    }));

    const summary = {
      totalBusinesses: mapped.length,
      activeBusinesses: mapped.filter((b) => b.isActive).length,
      trialBusinesses: mapped.filter((b) => b.subscriptionStatus === "TRIAL").length,
      paidBusinesses: mapped.filter((b) => b.subscriptionStatus === "ACTIVE").length,
      totalUsers,
      totalAppointments,
    };

    return NextResponse.json({ summary, businesses: mapped });
  } catch (error) {
    return handleSessionError(error);
  }
}
