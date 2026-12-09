import { NextResponse } from "next/server";
import { processEmailOutbox } from "@/lib/mail";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const result = await processEmailOutbox(50);
  return NextResponse.json(result);
}
