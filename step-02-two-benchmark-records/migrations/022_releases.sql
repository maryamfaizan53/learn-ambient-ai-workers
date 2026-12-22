-- Step 44: releases and the typed name tool, per company under forced row-level security.
-- name_releases: immutable snapshots of a shop's name rules (aliases the owner confirmed, pairs the owner said are
--   different people), each with a manifest of what it contains and why. A row's rules never change; the next
--   version is a new row. States: candidate -> canary -> released -> retired (or rolled_back).
-- dream_runs: one row per weekly learning run, with what it cost, for the learning budget and its stop rules.
-- experience.release_version: which release served the assignment, so canary and current can be compared.
CREATE TABLE IF NOT EXISTS name_releases (
  company_id   text NOT NULL,
  version      integer NOT NULL CHECK (version > 0),
  rules        jsonb NOT NULL,
  manifest     jsonb NOT NULL,
  state        text NOT NULL DEFAULT 'candidate' CHECK (state IN ('candidate', 'canary', 'released', 'retired', 'rolled_back')),
  reason       text,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  changed_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, version)
);
CREATE UNIQUE INDEX IF NOT EXISTS name_releases_one_released ON name_releases (company_id) WHERE state = 'released';
CREATE UNIQUE INDEX IF NOT EXISTS name_releases_one_canary ON name_releases (company_id) WHERE state = 'canary';
CREATE TABLE IF NOT EXISTS dream_runs (
  company_id   text NOT NULL,
  day          date NOT NULL,
  proposed     integer NOT NULL DEFAULT 0,
  passed       integer NOT NULL DEFAULT 0,
  cost_usd     numeric(12,6) NOT NULL DEFAULT 0,
  stopped      text,
  PRIMARY KEY (company_id, day)
);
ALTER TABLE experience ADD COLUMN IF NOT EXISTS release_version integer;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['name_releases', 'dream_runs'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (company_id = current_setting(''app.company_id'', true)) WITH CHECK (company_id = current_setting(''app.company_id'', true))', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE ON name_releases TO ledger_app;
GRANT SELECT, INSERT, UPDATE ON dream_runs TO ledger_app;
