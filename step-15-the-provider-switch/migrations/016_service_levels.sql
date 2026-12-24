-- Step 35: how long each job took, so the founder's first service level (a reply to an entry within
-- 1 minute) is measured from usage rows. Null for rows written before this migration.
ALTER TABLE usage_events ADD COLUMN IF NOT EXISTS duration_ms integer CHECK (duration_ms IS NULL OR duration_ms >= 0);
