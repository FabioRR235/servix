import { NextResponse } from "next/server";
import { z } from "zod";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { can } from "@/lib/rbac";
import { isValidBusinessLogoKey, resolveLogoUrl } from "@/lib/storage";
import { getAccessibleForeground, HEX_COLOR_REGEX } from "@/lib/theme";

const updateSettingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  timezone: z.string().trim().min(3).max(60).optional(),
  logoKey: z.string().trim().max(255).nullable().optional(),
  primaryColor: z.string().regex(HEX_COLOR_REGEX, "Cor primária inválida").optional(),
  secondaryColor: z.string().regex(HEX_COLOR_REGEX, "Cor secundária inválida").optional(),
  accentColor: z.string().regex(HEX_COLOR_REGEX, "Cor de destaque inválida").optional(),
  backgroundColor: z.string().regex(HEX_COLOR_REGEX, "Cor de fundo inválida").optional(),
  mode: z.enum(["SOLO", "TEAM"]).optional(),
});

function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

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
        logoKey: true,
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

    return NextResponse.json({
      ...business,
      logoUrl: resolveLogoUrl(business.logoKey),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "settings")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);

    const body = await req.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    if (parsed.data.timezone && !isValidIanaTimezone(parsed.data.timezone)) {
      return NextResponse.json(
        { error: "Fuso horário IANA inválido." },
        { status: 400 },
      );
    }

    if (
      !entitlements.allowCustomTheme &&
      (parsed.data.logoKey !== undefined ||
        parsed.data.primaryColor !== undefined ||
        parsed.data.secondaryColor !== undefined ||
        parsed.data.accentColor !== undefined ||
        parsed.data.backgroundColor !== undefined)
    ) {
      return NextResponse.json(
        { error: "Personalização de tema e logo requer um plano pago." },
        { status: 403 },
      );
    }

    if (
      parsed.data.logoKey !== undefined &&
      parsed.data.logoKey !== null &&
      !isValidBusinessLogoKey(parsed.data.logoKey, session.businessId)
    ) {
      return NextResponse.json(
        { error: "Chave de logo inválida para este negócio." },
        { status: 400 },
      );
    }

    const colorChecks = [
      { label: "primária", value: parsed.data.primaryColor },
      { label: "secundária", value: parsed.data.secondaryColor },
      { label: "de destaque", value: parsed.data.accentColor },
      { label: "de fundo", value: parsed.data.backgroundColor },
    ];
    for (const c of colorChecks) {
      if (c.value) {
        const contrast = getAccessibleForeground(c.value);
        if (!contrast.meetsWcagAa) {
          return NextResponse.json(
            {
              error: `A cor ${c.label} não possui contraste mínimo WCAG AA (4.5:1). Razão atual: ${contrast.ratio}:1`,
            },
            { status: 400 },
          );
        }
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
        logoKey: true,
        primaryColor: true,
        secondaryColor: true,
        accentColor: true,
        backgroundColor: true,
        mode: true,
      },
    });

    return NextResponse.json({
      ...updated,
      logoUrl: resolveLogoUrl(updated.logoKey),
    });
  } catch (error) {
    return handleSessionError(error);
  }
}
