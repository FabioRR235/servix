import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rawDb } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Token obrigatório"),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres")
    .max(100, "Senha muito longa"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipRate = await checkRateLimit(`reset-password:ip:${ip}`, 10, 60_000);
  if (!ipRate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const record = await rawDb.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!record || record.usedAt !== null || record.expiresAt.getTime() < Date.now()) {
    return NextResponse.json(
      { error: "Token inválido ou expirado." },
      { status: 400 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  await rawDb.$transaction([
    rawDb.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    rawDb.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    message: "Senha atualizada com sucesso.",
  });
}
