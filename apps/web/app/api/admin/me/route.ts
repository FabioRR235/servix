import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";

export async function GET() {
  try {
    const session = await requireSession();
    return NextResponse.json(session);
  } catch (error) {
    return handleSessionError(error);
  }
}
