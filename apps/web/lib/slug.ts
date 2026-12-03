import { rawDb } from "@/lib/db";

export const RESERVED_SLUGS = new Set([
  "admin",
  "adminlogin",
  "api",
  "login",
  "cadastro",
  "recuperar-senha",
  "nova-senha",
  "b",
  "_next",
  "favicon.ico",
  "perfil",
  "agendar",
  "avaliacao",
  "inicio",
  "public",
  "static",
  "assets",
]);

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase());
}

/**
 * Generates a unique, non-reserved slug from a business name or preferred slug.
 */
export async function generateUniqueSlug(input: string): Promise<string> {
  let base = slugify(input);
  if (!base || isReservedSlug(base)) {
    base = `${base || "negocio"}-studio`;
  }

  let candidate = base;
  let suffix = 1;

  while (true) {
    if (!isReservedSlug(candidate)) {
      const existing = await rawDb.business.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
    }
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}
