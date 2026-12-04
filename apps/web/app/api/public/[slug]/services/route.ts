import { NextResponse } from "next/server";
import { rawDb, scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";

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
      logoUrl: true,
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
        user: { select: { name: true } },
        memberServices: { select: { serviceId: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return NextResponse.json({
    business,
    services: services.map((s) => ({
      ...s,
      price: toMoneyNumber(s.price),
    })),
    members: members.map((m) => ({
      id: m.id,
      name: m.user.name,
      role: m.role,
      serviceIds: m.memberServices.map((ms) => ms.serviceId),
    })),
  });
}
