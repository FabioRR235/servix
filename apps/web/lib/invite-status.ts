export type InviteStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";

export function deriveInviteStatus(
  invite: {
    acceptedAt: Date | string | null;
    revokedAt: Date | string | null;
    expiresAt: Date | string;
  },
  now: Date = new Date(),
): InviteStatus {
  if (invite.acceptedAt) return "ACCEPTED";
  if (invite.revokedAt) return "REVOKED";
  if (new Date(invite.expiresAt).getTime() <= now.getTime()) return "EXPIRED";
  return "PENDING";
}
