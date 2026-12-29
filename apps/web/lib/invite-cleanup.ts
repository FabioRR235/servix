export interface InviteCleanupDb {
  memberInvite: {
    deleteMany(args: {
      where: {
        acceptedAt: null;
        expiresAt: { lt: Date };
        businessId?: string;
      };
    }): Promise<{ count: number }>;
  };
}

export interface CleanupExpiredInvitesOptions {
  now?: Date;
  businessId?: string;
  db?: InviteCleanupDb;
}

export interface CleanupExpiredInvitesResult {
  deletedCount: number;
  cleanedAt: string;
}

export async function cleanupExpiredInvites(
  options: CleanupExpiredInvitesOptions = {},
): Promise<CleanupExpiredInvitesResult> {
  const now = options.now ?? new Date();
  const db =
    options.db ?? (await import("@/lib/db")).rawDb;

  const where: {
    acceptedAt: null;
    expiresAt: { lt: Date };
    businessId?: string;
  } = {
    acceptedAt: null,
    expiresAt: { lt: now },
  };

  if (options.businessId) {
    where.businessId = options.businessId;
  }

  const result = await db.memberInvite.deleteMany({ where });

  return {
    deletedCount: result.count,
    cleanedAt: now.toISOString(),
  };
}
