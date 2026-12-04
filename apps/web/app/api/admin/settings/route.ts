import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { can } from "@/lib/rbac";
import { getAccessibleForeground, HEX_COLOR_REGEX } from "@/lib/theme";

const updateSettingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  timezone: z.string().trim().min(3).max(60).optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  primaryColor: z.string().regex(HEX_COLOR_REGEX, "Cor primária inválida").optional(),
  secondaryColor: z.string().regex(HEX_COLOR_REGEX, "Cor secundária inválida").optional(),
  accentColor: z.string().regex(HEX_COLOR_REGEX, "Cor de destaque inválida").optional(),
  backgroundColor: z.string().regex(HEX_COLOR_REGEX, "Cor de fundo inválida").optional(),
  mode: z.enum(["SOLO", "TEAM"]).optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const business = await rawDb.business.findUnique({
      where: { id: session.businessId },
      select: {
        id: true,
        name: true,
        slug: true,
        timezone: true,
        logoUrl: true,
        primaryColor: true,
        secondaryColor: true,
        accentColor: true,
        backgroundColor: true,
        mode: true,
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negócio não encontrado" }, { status: 404 });
    }

    return NextResponse.json(business);
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "update", "settings")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    if (parsed.data.primaryColor) {
      const contrast = getAccessibleForeground(parsed.data.primaryColor);
      if (!contrast.meetsWcagAa) {
        return NextResponse.json(
          {
            error: `A cor primária não possui contraste mínimo WCAG AA (4.5:1). Razão atual: ${contrast.ratio}:1`,
          },
          { status: 400 },
        );
      }
    }

    const updated = await rawDb.business.update({
      where: { id: session.businessId },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        slug: true,
        timezone: true,
        logoUrl: true,
        primaryColor: true,
        secondaryColor: true,
        accentColor: true,
        backgroundColor: true,
        mode: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleSessionError(error);
  }
}
