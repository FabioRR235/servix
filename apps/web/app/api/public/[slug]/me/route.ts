import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { evaluateCustomerCancellation } from "@/lib/cancellation-policy";
import { rawDb } from "@/lib/db";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function GET(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { slug } = await params;

  const business = await rawDb.business.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, timezone: true },
  });

  if (!business) {
    return NextResponse.json({ error: "Negócio não encontrado." }, { status: 404 });
  }

  const user = await rawDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, phone: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  }

  const client = await rawDb.client.findUnique({
    where: {
      businessId_userId: {
        businessId: business.id,
        userId: user.id,
      },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      appointments: {
        orderBy: { startsAt: "desc" },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          status: true,
          reviewToken: true,
          member: {
            select: {
              user: { select: { name: true } },
            },
          },
          services: {
            select: {
              serviceName: true,
              price: true,
              durationMinutes: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    business,
    user,
    client: client
      ? {
          id: client.id,
          name: client.name,
          phone: client.phone,
          email: client.email,
        }
      : null,
    appointments: (client?.appointments ?? []).map((apt) => {
      const cancellation = evaluateCustomerCancellation({
        status: apt.status,
        startsAt: apt.startsAt,
        timezone: business.timezone,
      });

      return {
        id: apt.id,
        startsAt: apt.startsAt,
        endsAt: apt.endsAt,
        status: apt.status,
        reviewToken: apt.reviewToken,
        canCancel: cancellation.canCancel,
        cancellationReason: cancellation.reason,
        professionalName: apt.member.user.name,
        services: apt.services.map((s) => ({
          serviceName: s.serviceName,
          price: Number(s.price),
          durationMinutes: s.durationMinutes,
        })),
      };
    }),
  });
}
