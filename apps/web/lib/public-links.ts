export function getAppBaseUrl(): string {
  const raw =
    process.env.APP_URL ||
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  return raw.replace(/\/+$/, "");
}

export function buildPublicBookingUrl(slug: string): string {
  const cleanSlug = slug.replace(/^\/+/, "");
  return `${getAppBaseUrl()}/b/${cleanSlug}/login`;
}
