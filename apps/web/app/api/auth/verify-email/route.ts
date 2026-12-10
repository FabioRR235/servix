import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.json({ error: "Token obrigatório" }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const user = await rawDb.user.findUnique({
    where: { emailVerifyTokenHash: tokenHash },
    select: { id: true, emailVerifiedAt: true, emailVerifyExpiresAt: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Token inválido ou expirado" }, { status: 404 });
  }

  if (user.emailVerifyExpiresAt && user.emailVerifyExpiresAt.getTime() < Date.now()) {
    await rawDb.user.update({
      where: { id: user.id },
      data: {
        emailVerifyTokenHash: null,
        emailVerifyExpiresAt: null,
      },
    });
    return NextResponse.json(
      { error: "Token expirado. Solicite um novo e-mail de confirmação." },
      { status: 410 },
    );
  }

  await rawDb.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      emailVerifyTokenHash: null,
      emailVerifyExpiresAt: null,
    },
  });

  const appUrl = (process.env.APP_URL || process.env.AUTH_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  return NextResponse.redirect(`${appUrl}/adminLogin?verified=1`);
}
