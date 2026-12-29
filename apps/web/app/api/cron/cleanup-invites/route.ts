import { NextResponse } from "next/server";
import { cleanupExpiredInvites } from "@/lib/invite-cleanup";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const result = await cleanupExpiredInvites();
  return NextResponse.json(result);
}
