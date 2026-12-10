import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipRate = await checkRateLimit(`forgot-password:ip:${ip}`, 10, 60_000);
  if (!ipRate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const emailRate = await checkRateLimit(`forgot-password:email:${email}`, 3, 5 * 60_000);
  if (!emailRate.allowed) {
    return NextResponse.json(
      { error: "Aguarde alguns minutos antes de solicitar uma nova redefinição." },
      { status: 429, headers: { "Retry-After": String(emailRate.retryAfterSeconds) } },
    );
  }

  const user = await rawDb.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      memberships: {
        select: { businessId: true },
        take: 1,
      },
    },
  });

  if (user) {
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60_000);

    await rawDb.$transaction([
      rawDb.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      rawDb.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const appUrl = (process.env.APP_URL || process.env.AUTH_URL || "http://localhost:3000").replace(
      /\/+$/,
      "",
    );
    await enqueueEmail({
      businessId: user.memberships[0]?.businessId ?? null,
      to: user.email,
      template: "password_reset",
      payload: {
        name: user.name,
        resetUrl: `${appUrl}/reset-password?token=${rawToken}`,
      },
    }).catch((err) => console.warn("Falha ao enfileirar password_reset:", err));
  }

  return NextResponse.json({
    ok: true,
    message:
      "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.",
  });
}
