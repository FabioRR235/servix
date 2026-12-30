import { NextResponse } from "next/server";
import { rawDb, scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";
import { resolveLogoUrl } from "@/lib/storage";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(_req: Request, { params }: Params) {
  const { slug } = await params;

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      timezone: true,
      logoKey: true,
      primaryColor: true,
      secondaryColor: true,
      accentColor: true,
      backgroundColor: true,
      mode: true,
    },
  });

  if (!business) {
    return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
  }

  const db = scopedDb(business.id);
  const [services, members] = await Promise.all([
    db.service.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    db.businessMember.findMany({
      where: { isActive: true, canAcceptAppointments: true },
      include: {
        user: { select: { name: true, image: true } },
        memberServices: { select: { serviceId: true } },
        scheduleConfigs: {
          where: { isOpen: true },
          select: { dayOfWeek: true },
        },
        blockedDates: {
          select: { date: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return NextResponse.json({
    business: {
      id: business.id,
      name: business.name,
      slug: business.slug,
      timezone: business.timezone,
      logoUrl: resolveLogoUrl(business.logoKey),
      primaryColor: business.primaryColor,
      secondaryColor: business.secondaryColor,
      accentColor: business.accentColor,
      backgroundColor: business.backgroundColor,
      mode: business.mode,
    },
    services: services.map((s) => ({
      ...s,
      price: toMoneyNumber(s.price),
    })),
    members: members.map((m) => ({
      id: m.id,
      name: m.user.name,
      imageUrl: m.user.image,
      role: m.role,
      serviceIds: m.memberServices.map((ms) => ms.serviceId),
      openDays: m.scheduleConfigs.map((sc) => sc.dayOfWeek),
      blockedDates: m.blockedDates.map((bd) => bd.date.toISOString().slice(0, 10)),
    })),
  });
}
