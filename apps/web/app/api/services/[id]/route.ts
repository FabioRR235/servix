import { scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";
import { NextResponse } from "next/server";

// TODO(M2/M3): obter businessId da sessão autenticada via requireSession()
const TEMP_BUSINESS_ID = "default-business";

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
    const db = scopedDb(TEMP_BUSINESS_ID);

    const updated = await db.service.update({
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

    return NextResponse.json({
      ...updated,
      price: toMoneyNumber(updated.price),
    });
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