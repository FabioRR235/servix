import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { handleSessionError, requireSession } from "@/lib/auth-session";
import { can } from "@/lib/rbac";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const MAX_BYTES = 2 * 1024 * 1024; // 2MB

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!can(session.role, "update", "settings")) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo de imagem obrigatório" },
        { status: 400 },
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Formato não suportado. Use PNG, JPG ou WebP." },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Arquivo muito grande. Tamanho máximo: 2MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dir = path.join(process.cwd(), "public", "uploads", "logos");
    await mkdir(dir, { recursive: true });

    const filename = `${session.businessId}-${Date.now()}.${ext}`;
    await writeFile(path.join(dir, filename), buffer);

    return NextResponse.json({ url: `/uploads/logos/${filename}` });
  } catch (error) {
    return handleSessionError(error);
  }
}
