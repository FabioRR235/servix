import { readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { rawDb } from "../lib/db";
import { detectImageFormat, getStorageProvider } from "../lib/storage";

async function main() {
  const dir = path.join(process.cwd(), "public", "uploads", "logos");
  let files: string[] = [];
  try {
    files = await readdir(dir);
  } catch {
    console.log("Nenhum diretório public/uploads/logos encontrado.");
    return;
  }

  const storage = getStorageProvider();

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const buffer = await readFile(fullPath);
    const detected = detectImageFormat(buffer);
    if (!detected) {
      console.warn(`Ignorando arquivo inválido: ${file}`);
      continue;
    }

    const businessId = file.split("-")[0];
    if (!businessId) continue;

    const business = await rawDb.business.findUnique({
      where: { id: businessId },
      select: { id: true, logoKey: true },
    });

    if (!business) {
      console.warn(`Negócio não encontrado para ${file}`);
      continue;
    }

    const key = `logos/${file}`;
    await storage.put({ key, body: buffer, contentType: detected.mime });
    await rawDb.business.update({
      where: { id: business.id },
      data: { logoKey: key },
    });
    await unlink(fullPath);
    console.log(`Migrado: ${file} -> ${key}`);
  }
}

main()
  .catch((err) => {
    console.error("Erro na migração de logos:", err);
    process.exit(1);
  })
  .finally(async () => {
    await rawDb.$disconnect();
  });
