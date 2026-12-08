import { headers } from "next/headers";
import { rawDb } from "@/lib/db";
import { resolveLogoUrl } from "@/lib/storage";

const businessThemeSelect = {
  id: true,
  name: true,
  slug: true,
  logoKey: true,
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

function extractSubdomainFromHost(rawHost: string | null): string | null {
  if (!rawHost) return null;

  const host = rawHost.split(":")[0].trim().toLowerCase();
  if (!host || host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return null;
  }

  const rootDomain = (
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    process.env.ROOT_DOMAIN ||
    ""
  )
    .split(":")[0]
    .trim()
    .toLowerCase();

  if (rootDomain) {
    if (host === rootDomain || host === `www.${rootDomain}`) {
      return null;
    }
    if (host.endsWith(`.${rootDomain}`)) {
      const sub = host.slice(0, -(rootDomain.length + 1));
      if (!sub || sub === "www" || sub.includes(".")) return null;
      return sub;
    }
    return null;
  }

  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    return sub && sub !== "www" && !sub.includes(".") ? sub : null;
  }

  // Default Vercel preview/production domains (e.g. app.vercel.app) are root hosts
  if (host.endsWith(".vercel.app")) {
    return null;
  }

  const parts = host.split(".");
  if (parts.length >= 3 && parts[0] !== "www") {
    return parts[0];
  }

  return null;
}

/**
 * Resolves a business from the request Host subdomain when present.
 * On the root domain (e.g. servix.com or localhost:3000), returns null so `/`
 * always renders the Servix institutional experience (signup & login).
 */
export async function getActiveBusiness(): Promise<ActiveBusinessTheme | null> {
  const reqHeaders = await headers();
  const host = reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host");
  const subdomain = extractSubdomainFromHost(host);

  if (!subdomain) {
    return null;
  }

  const business = await rawDb.business.findUnique({
    where: { slug: subdomain },
    select: businessThemeSelect,
  });

  if (!business) return null;

  return {
    id: business.id,
    name: business.name,
    slug: business.slug,
    logoUrl: resolveLogoUrl(business.logoKey),
    primaryColor: business.primaryColor,
    secondaryColor: business.secondaryColor,
    accentColor: business.accentColor,
    backgroundColor: business.backgroundColor,
  };
}
