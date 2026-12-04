import { auth } from "@/auth";
import { rawDb } from "@/lib/db";

const businessThemeSelect = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  primaryColor: true,
  secondaryColor: true,
  accentColor: true,
  backgroundColor: true,
} as const;

export type ActiveBusinessTheme = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
};

/**
 * Resolves the active business for theming and branding:
 * uses the authenticated session's businessId when present,
 * otherwise falls back to the first registered business.
 */
export async function getActiveBusiness(): Promise<ActiveBusinessTheme | null> {
  const session = await auth();
  const businessId = session?.user?.businessId;

  if (businessId) {
    const business = await rawDb.business.findUnique({
      where: { id: businessId },
      select: businessThemeSelect,
    });
    if (business) return business;
  }

  return rawDb.business.findFirst({
    orderBy: { createdAt: "asc" },
    select: businessThemeSelect,
  });
}
