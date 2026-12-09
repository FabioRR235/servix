import { NextResponse } from "next/server";
import { verifyOptOutSignature } from "@/app/api/cron/appointment-reminders/route";
import { rawDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId")?.trim() ?? "";
  const sig = searchParams.get("sig")?.trim() ?? "";

  if (!clientId || !sig || !verifyOptOutSignature(clientId, sig)) {
    return NextResponse.json({ error: "Link inválido" }, { status: 400 });
  }

  await rawDb.client.update({
    where: { id: clientId },
    data: { remindersOptOut: true },
  });

  return new NextResponse(
    "<html><body style='font-family:sans-serif;padding:2rem;text-align:center'><h1>Lembretes cancelados</h1><p>Você não receberá mais lembretes automáticos por e-mail.</p></body></html>",
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    },
  );
}
