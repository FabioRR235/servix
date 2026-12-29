import type { SessionRole } from "@/auth";
import { rawDb } from "@/lib/db";

export interface GoogleProfileInput {
  email?: string | null;
  emailVerified?: boolean;
  name?: string | null;
  image?: string | null;
  providerAccountId: string;
}

export interface ResolvedTeamUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  memberId: string;
  businessId: string;
  businessSlug: string;
  businessName: string;
  role: SessionRole;
  isSuperAdmin: boolean;
}

function normalizeGoogleImageUrl(image?: string | null): string | null {
  const trimmed = image?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export type ResolveGoogleTeamResult =
  | { ok: true; user: ResolvedTeamUser }
  | { ok: false; reason: "EMAIL_NOT_VERIFIED" | "USER_NOT_ELIGIBLE" };

export async function resolveGoogleTeamUser(
  input: GoogleProfileInput,
): Promise<ResolveGoogleTeamResult> {
  if (!input.emailVerified || !input.email) {
    return { ok: false, reason: "EMAIL_NOT_VERIFIED" };
  }

  const normalizedEmail = input.email.toLowerCase();

  const existingAccount = await rawDb.authAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: "google",
        providerAccountId: input.providerAccountId,
      },
    },
    include: {
      user: {
        include: {
          memberships: {
            where: {
              isActive: true,
              business: { isActive: true },
            },
            include: {
              business: {
                select: { id: true, slug: true, name: true },
              },
            },
            orderBy: { createdAt: "asc" },
            take: 1,
          },
        },
      },
    },
  });

  const user =
    existingAccount?.user ??
    (await rawDb.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        memberships: {
          where: {
            isActive: true,
            business: { isActive: true },
          },
          include: {
            business: {
              select: { id: true, slug: true, name: true },
            },
          },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
      },
    }));

  if (!user) {
    return { ok: false, reason: "USER_NOT_ELIGIBLE" };
  }

  const membership = user.memberships[0];
  if (!membership && !user.isSuperAdmin) {
    return { ok: false, reason: "USER_NOT_ELIGIBLE" };
  }

  if (!existingAccount) {
    const existingProviderAccount = await rawDb.authAccount.findFirst({
      where: {
        userId: user.id,
        provider: "google",
      },
      select: { id: true, providerAccountId: true },
    });

    if (
      existingProviderAccount &&
      existingProviderAccount.providerAccountId !== input.providerAccountId
    ) {
      return { ok: false, reason: "USER_NOT_ELIGIBLE" };
    }

    await rawDb.authAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: input.providerAccountId,
        },
      },
      update: {},
      create: {
        userId: user.id,
        provider: "google",
        providerAccountId: input.providerAccountId,
      },
    });
  }

  const image = normalizeGoogleImageUrl(input.image);
  let persistedImage = user.image;
  if (image && image !== user.image) {
    await rawDb.user.update({
      where: { id: user.id },
      data: { image },
    });
    persistedImage = image;
  }

  return {
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: persistedImage,
      memberId: membership?.id ?? "",
      businessId: membership?.business.id ?? "",
      businessSlug: membership?.business.slug ?? "",
      businessName: membership?.business.name ?? "Servix",
      role: membership?.role ?? "ADMIN",
      isSuperAdmin: user.isSuperAdmin,
    },
  };
}

export type ResolveGoogleClientResult =
  | { ok: true; user: ResolvedTeamUser }
  | { ok: false; reason: "EMAIL_NOT_VERIFIED" | "ACCOUNT_CONFLICT" };

export async function resolveGoogleClientUser(
  input: GoogleProfileInput,
): Promise<ResolveGoogleClientResult> {
  if (!input.emailVerified || !input.email) {
    return { ok: false, reason: "EMAIL_NOT_VERIFIED" };
  }

  const normalizedEmail = input.email.toLowerCase();

  const existingAccount = await rawDb.authAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: "google",
        providerAccountId: input.providerAccountId,
      },
    },
    include: { user: true },
  });

  let user =
    existingAccount?.user ??
    (await rawDb.user.findUnique({
      where: { email: normalizedEmail },
    }));

  const image = normalizeGoogleImageUrl(input.image);
  if (!user) {
    const fallbackName = normalizedEmail.split("@")[0] || "Cliente";
    user = await rawDb.user.create({
      data: {
        name: input.name?.trim() || fallbackName,
        email: normalizedEmail,
        image,
        passwordHash: null,
        emailVerifiedAt: new Date(),
      },
    });
  } else if (image && image !== user.image) {
    user = await rawDb.user.update({
      where: { id: user.id },
      data: { image },
    });
  }

  if (!existingAccount) {
    const existingProviderAccount = await rawDb.authAccount.findFirst({
      where: {
        userId: user.id,
        provider: "google",
      },
      select: { id: true, providerAccountId: true },
    });

    if (
      existingProviderAccount &&
      existingProviderAccount.providerAccountId !== input.providerAccountId
    ) {
      return { ok: false, reason: "ACCOUNT_CONFLICT" };
    }

    await rawDb.authAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: input.providerAccountId,
        },
      },
      update: {},
      create: {
        userId: user.id,
        provider: "google",
        providerAccountId: input.providerAccountId,
      },
    });
  }

  return {
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      memberId: "",
      businessId: "",
      businessSlug: "",
      businessName: "Servix",
      role: "CLIENT",
      isSuperAdmin: user.isSuperAdmin,
    },
  };
}
