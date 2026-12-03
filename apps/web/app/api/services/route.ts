import { scopedDb } from "@/lib/db";
import { toMoneyNumber } from "@/lib/money";
import { serviceSchema } from "@/lib/validations/service";
import { NextResponse } from "next/server";

// TODO(M2/M3): obter businessId da sessão autenticada via requireSession()
const TEMP_BUSINESS_ID = "default-business";

export async function GET() {
  const db = scopedDb(TEMP_BUSINESS_ID);
  const services = await db.service.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(
    services.map((service) => ({
      ...service,
      price: toMoneyNumber(service.price),
    })),
  );
}

export async function POST(req: Request) {
  const body = await req.json();

  const parsed = serviceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(parsed.error.flatten(), { status: 400 });
  }

  const db = scopedDb(TEMP_BUSINESS_ID);
  const service = await db.service.create({
    data: parsed.data as never,
  });

  return NextResponse.json({
    ...service,
    price: toMoneyNumber(service.price),
  });
}
