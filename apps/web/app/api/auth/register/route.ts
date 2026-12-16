import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { rawDb } from "@/lib/db";
import { enqueueEmail } from "@/lib/mail";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateUniqueSlug, isReservedSlug } from "@/lib/slug";
import { registerBusinessSchema } from "@/lib/validations/auth";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`register:${ip}`, 10, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em instantes." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = registerBusinessSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await rawDb.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return NextResponse.json(
      { error: "Já existe uma conta cadastrada com este e-mail." },
      { status: 409 },
    );
  }

  if (parsed.data.slug && isReservedSlug(parsed.data.slug)) {
    return NextResponse.json(
      { error: "Este endereço (slug) é reservado." },
      { status: 400 },
    );
  }

  const slug = await generateUniqueSlug(
    parsed.data.slug ?? parsed.data.businessName,
  );
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const rawVerifyToken = randomBytes(32).toString("hex");
  const emailVerifyTokenHash = createHash("sha256")
    .update(rawVerifyToken)
    .digest("hex");
  const emailVerifyExpiresAt = new Date(Date.now() + 24 * 60 * 60_000);
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60_000);

  const created = await rawDb.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        emailVerifyTokenHash,
        emailVerifyExpiresAt,
      },
    });

    const business = await tx.business.create({
      data: {
        name: parsed.data.businessName,
        slug,
        mode: "SOLO",
        plan: "TRIAL",
        subscriptionStatus: "TRIAL",
        trialEndsAt,
      },
    });

    const member = await tx.businessMember.create({
      data: {
        userId: user.id,
        businessId: business.id,
        role: "ADMIN",
        isActive: true,
        canAcceptAppointments: true,
      },
    });

    // Default schedule: Mon-Fri 09:00-18:00, Sat 09:00-13:00, Sun closed
    const defaultDays = [
      { dayOfWeek: 0, isOpen: false, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 1, isOpen: true, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 2, isOpen: true, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 3, isOpen: true, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 4, isOpen: true, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 5, isOpen: true, startTime: "09:00", endTime: "18:00" },
      { dayOfWeek: 6, isOpen: true, startTime: "09:00", endTime: "13:00" },
    ];

    await tx.scheduleConfig.createMany({
      data: defaultDays.map((day) => ({
        businessId: business.id,
        memberId: member.id,
        ...day,
        slotIntervalMinutes: 30,
      })),
    });

    return { user, business, member };
  });

  const appUrl = (process.env.APP_URL || process.env.AUTH_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  await enqueueEmail({
    businessId: created.business.id,
    to: created.user.email,
    template: "verify_email",
    payload: {
      name: created.user.name,
      verifyUrl: `${appUrl}/api/auth/verify-email?token=${rawVerifyToken}`,
    },
  }).catch((err) => console.warn("Falha ao enfileirar verify_email:", err));

  await enqueueEmail({
    businessId: created.business.id,
    to: created.user.email,
    template: "welcome_admin",
    payload: {
      name: created.user.name,
      businessName: created.business.name,
    },
  }).catch((err) => console.warn("Falha ao enfileirar welcome_admin:", err));

  const superAdminNotifyEmail = process.env.SEED_SUPERADMIN_EMAIL;
  if (superAdminNotifyEmail) {
    await enqueueEmail({
      businessId: created.business.id,
      to: superAdminNotifyEmail,
      template: "new_business_superadmin",
      payload: {
        businessName: created.business.name,
        slug: created.business.slug,
        ownerEmail: created.user.email,
      },
    }).catch((err) => console.warn("Falha ao enfileirar new_business_superadmin:", err));
  }

  return NextResponse.json(
    {
      user: {
        id: created.user.id,
        name: created.user.name,
        email: created.user.email,
      },
      business: {
        id: created.business.id,
        name: created.business.name,
        slug: created.business.slug,
      },
      member: {
        id: created.member.id,
        role: created.member.role,
      },
    },
    { status: 201 },
  );
}
