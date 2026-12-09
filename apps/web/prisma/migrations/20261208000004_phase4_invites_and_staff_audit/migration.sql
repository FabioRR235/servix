-- Phase 4: Invite revocation & payment receiver audit
ALTER TABLE "member_invites"
  ADD COLUMN "revokedAt" TIMESTAMP(3);

ALTER TABLE "appointments"
  ADD COLUMN "receivedByMemberId" TEXT;

ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_receivedByMemberId_fkey"
  FOREIGN KEY ("receivedByMemberId") REFERENCES "business_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;
