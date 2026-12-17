export function getAppBaseUrl(): string {
  const raw =
    process.env.APP_URL ||
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  if (!raw) {
    throw new Error(
      "APP_URL, AUTH_URL ou NEXT_PUBLIC_APP_URL precisa estar configurada."
    );
  }

  return raw.replace(/\/+$/, "");
}

export function buildPublicBookingUrl(slug: string): string {
  const cleanSlug = slug.replace(/^\/+/, "");
  return `${getAppBaseUrl()}/b/${cleanSlug}`;
}
