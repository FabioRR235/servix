import { prisma } from "@/lib/prisma";
import { serviceSchema } from "@/lib/validations/service";
import { NextResponse } from "next/server";

export async function GET() {
  const services = await prisma.service.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(
    services.map((service) => ({
      ...service,
      price: Number(service.price),
    })),
  );
}

export async function POST(req: Request) {
  const body = await req.json();

  const parsed = serviceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(parsed.error.flatten(), { status: 400 });
  }

  const service = await prisma.service.create({
    data: parsed.data,
  });

  return NextResponse.json({
    ...service,
    price: Number(service.price),
  });
}
