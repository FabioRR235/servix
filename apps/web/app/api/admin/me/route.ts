import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { passwordSchema } from "@/lib/validations/password";
import { optionalPhoneSchema } from "@/lib/validations/phone";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres").max(80).optional(),
  email: z.string().trim().email("E-mail inválido").optional(),
  phone: optionalPhoneSchema.nullable(),
  currentPassword: z.string().min(1).optional(),
  newPassword: passwordSchema.optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const user = await rawDb.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      ...user,
      role: session.role,
      businessId: session.businessId,
      businessName: session.businessName,
      businessSlug: session.businessSlug,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, email, phone, currentPassword, newPassword } = parsed.data;

    const currentUser = await rawDb.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!currentUser) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const updateData: {
      name?: string;
      email?: string;
      phone?: string | null;
      passwordHash?: string;
    } = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (phone !== undefined) {
      updateData.phone = phone && phone.length > 0 ? phone : null;
    }

    if (email !== undefined && email.toLowerCase() !== currentUser.email.toLowerCase()) {
      const normalizedEmail = email.toLowerCase();
      const existing = await rawDb.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existing && existing.id !== currentUser.id) {
        return NextResponse.json(
          { error: "Já existe uma conta utilizando este e-mail." },
          { status: 409 },
        );
      }
      updateData.email = normalizedEmail;
    }

    if (newPassword !== undefined) {
      if (!currentUser.passwordHash) {
        return NextResponse.json(
          { error: "Esta conta usa login Google e não possui senha atual." },
          { status: 400 },
        );
      }
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Informe a senha atual para definir uma nova senha." },
          { status: 400 },
        );
      }
      const validPassword = await bcrypt.compare(currentPassword, currentUser.passwordHash);
      if (!validPassword) {
        return NextResponse.json(
          { error: "Senha atual incorreta." },
          { status: 400 },
        );
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await rawDb.user.update({
      where: { id: session.userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      ...updated,
      role: session.role,
      businessId: session.businessId,
      businessName: session.businessName,
      businessSlug: session.businessSlug,
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
