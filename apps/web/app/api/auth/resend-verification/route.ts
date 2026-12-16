import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const resendSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipRate = await checkRateLimit(`resend-verify:ip:${ip}`, 10, 60_000);
  if (!ipRate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = resendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const emailRate = await checkRateLimit(`resend-verify:email:${email}`, 3, 5 * 60_000);
  if (!emailRate.allowed) {
    return NextResponse.json(
      { error: "Aguarde alguns minutos antes de solicitar outro e-mail de confirmação." },
      { status: 429, headers: { "Retry-After": String(emailRate.retryAfterSeconds) } },
    );
  }

  const user = await rawDb.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      memberships: {
        select: { businessId: true },
        take: 1,
      },
    },
  });

  if (user && !user.emailVerifiedAt) {
    const rawVerifyToken = randomBytes(32).toString("hex");
    const emailVerifyTokenHash = createHash("sha256")
      .update(rawVerifyToken)
      .digest("hex");
    const emailVerifyExpiresAt = new Date(Date.now() + 24 * 60 * 60_000);

    await rawDb.user.update({
      where: { id: user.id },
      data: {
        emailVerifyTokenHash,
        emailVerifyExpiresAt,
      },
    });

    const appUrl = (process.env.APP_URL || process.env.AUTH_URL || "http://localhost:3000").replace(
      /\/+$/,
      "",
    );
    await enqueueEmail({
      businessId: user.memberships[0]?.businessId ?? null,
      to: user.email,
      template: "verify_email",
      payload: {
        name: user.name,
        verifyUrl: `${appUrl}/api/auth/verify-email?token=${rawVerifyToken}`,
      },
    }).catch((err) => console.warn("Falha ao enfileirar verify_email:", err));
  }

  return NextResponse.json({
    ok: true,
    message:
      "Se o e-mail estiver cadastrado e pendente de confirmação, enviaremos um novo link.",
  });
}
