-- Step 14: the worker's own computer. A run is one month's close; its steps are only ever added, so a run whose machine
-- or worker died goes on. No key, command or file path of a person's has a column here.
CREATE TABLE IF NOT EXISTS computer_runs (
  org_id       text NOT NULL,
  id           text NOT NULL CHECK (id ~ '^cr-[0-9a-f]{24}$'),
  key          text NOT NULL,              -- the duty, the month, and which try
  duty         text NOT NULL,
  month        text NOT NULL CHECK (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  inputs       text NOT NULL,              -- the digest of every input's version
  status       text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'waiting', 'done', 'stopped')),
  reason       text,
  cost_usd     numeric(12, 6) NOT NULL DEFAULT 0,
  machine_ms   bigint NOT NULL DEFAULT 0,
  started_at   timestamptz NOT NULL,
  lease_until  timestamptz NOT NULL,
  ended_at     timestamptz,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, key),
  CHECK ((status IN ('done', 'stopped')) = (ended_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS computer_steps (
  org_id  text NOT NULL,
  run_id  text NOT NULL,
  seq     bigint GENERATED ALWAYS AS IDENTITY,
  step    text NOT NULL,
  detail  jsonb NOT NULL DEFAULT '{}',
  at      timestamptz NOT NULL,
  PRIMARY KEY (org_id, run_id, seq),
  FOREIGN KEY (org_id, run_id) REFERENCES computer_runs (org_id, id)
);
-- The workbook a person was given, after code checked it, and what they said about it. The working files are in the
-- company's own part of the bucket, for thirty days; this is the record that stays.
CREATE TABLE IF NOT EXISTS computer_documents (
  org_id     text NOT NULL,
  id         text NOT NULL,
  run_id     text NOT NULL,
  name       text NOT NULL,
  sha256     text NOT NULL,
  content    text NOT NULL,                -- base64
  sources    jsonb NOT NULL,               -- every input: its source, version and hash
  at         timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, run_id),
  FOREIGN KEY (org_id, run_id) REFERENCES computer_runs (org_id, id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['computer_runs', 'computer_steps', 'computer_documents'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON computer_runs, computer_steps, computer_documents TO ledger_app;
GRANT UPDATE (status, reason, cost_usd, machine_ms, lease_until, ended_at) ON computer_runs TO ledger_app;
