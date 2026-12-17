import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { handleSessionError, requireNoPendingCashClosing, requireSession } from "@/lib/auth-session";
import { rawDb } from "@/lib/db";
import { loadBusinessEntitlements, requireActiveBusiness } from "@/lib/entitlements";
import { can } from "@/lib/rbac";
import { detectImageFormat, getStorageProvider } from "@/lib/storage";

const MAX_BYTES = 2 * 1024 * 1024; // 2MB

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    await requireNoPendingCashClosing(session);
    if (!can(session.role, "update", "settings")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const entitlements = await loadBusinessEntitlements(session.business);
    requireActiveBusiness(entitlements);
    if (!entitlements.allowCustomTheme) {
      return NextResponse.json(
        { error: "Upload de logo personalizado requer um plano pago." },
        { status: 403 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo de imagem obrigatório" },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Arquivo inválido ou muito grande. Tamanho máximo: 2MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Formato não suportado. Envie PNG, JPG ou WebP válido." },
        { status: 400 },
      );
    }

    const storage = getStorageProvider();
    const current = await rawDb.business.findUnique({
      where: { id: session.businessId },
      select: { logoKey: true },
    });

    const key = `logos/${session.businessId}-${randomUUID()}.${detected.ext}`;
    await storage.put({
      key,
      body: buffer,
      contentType: detected.mime,
    });

    await rawDb.business.update({
      where: { id: session.businessId },
      data: { logoKey: key },
    });

    if (current?.logoKey && current.logoKey !== key && !current.logoKey.startsWith("/")) {
      await storage.delete(current.logoKey).catch((err) => {
        console.warn("Falha ao remover logo antigo do storage:", err);
      });
    }

    return NextResponse.json({ key, url: storage.publicUrl(key) });
  } catch (error) {
    return handleSessionError(error);
  }
}
