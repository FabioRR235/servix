import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(
  req: Request,
  { params }: Params
) {
  try {
    const { id } = await params;

    const body = await req.json();

    const updated = await prisma.service.update({
      where: {
        id,
      },

      data: {
        name: body.name,

        durationMinutes: Number(body.durationMinutes),

        price: Number(body.price),

        isActive: Boolean(body.isActive),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Erro ao atualizar serviço",
      },
      {
        status: 500,
      },
    );
  }
}