-- Prevent overlapping active appointments per professional at the database level
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_overlap"
  EXCLUDE USING gist (
    "memberId" WITH =,
    tsrange("startsAt", "endsAt") WITH &&
  )
  WHERE ("status" NOT IN ('CANCELED', 'NO_SHOW'));
