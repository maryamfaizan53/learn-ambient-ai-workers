-- Step 13: the worker's own browser. A run is one visit to one portal; its steps are only ever added, so a run whose
-- session or worker died goes on from the last one. Hosts and paths only: no query string, cookie, password or Live
-- View link has a column here.
CREATE TABLE IF NOT EXISTS browser_runs (
  org_id       text NOT NULL,
  id           text NOT NULL CHECK (id ~ '^br-[0-9a-f]{24}$'),
  key          text NOT NULL,              -- what the visit is for: a Thursday, an email, or an approved action
  kind         text NOT NULL CHECK (kind IN ('statement', 'advice')),
  duty         text NOT NULL,
  portal       text NOT NULL,
  input        jsonb NOT NULL DEFAULT '{}',
  status       text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'waiting', 'done', 'stopped')),
  reason       text,
  result       jsonb,
  told         boolean NOT NULL DEFAULT false,
  started_at   timestamptz NOT NULL,
  lease_until  timestamptz NOT NULL,
  wait_until   timestamptz,
  ended_at     timestamptz,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, key),
  CHECK ((status = 'waiting') = (wait_until IS NOT NULL)),
  CHECK ((status IN ('done', 'stopped')) = (ended_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS browser_steps (
  org_id  text NOT NULL,
  run_id  text NOT NULL,
  seq     bigint GENERATED ALWAYS AS IDENTITY,
  step    text NOT NULL,
  actor   text NOT NULL,                   -- worker:... or the person who stepped in
  host    text NOT NULL,
  path    text NOT NULL CHECK (path !~ '[?#]'),
  detail  jsonb NOT NULL DEFAULT '{}',
  at      timestamptz NOT NULL,
  PRIMARY KEY (org_id, run_id, seq),
  FOREIGN KEY (org_id, run_id) REFERENCES browser_runs (org_id, id)
);
-- What a page or a file said, word for word, with where it came from. Data to read, never opened.
CREATE TABLE IF NOT EXISTS browser_documents (
  org_id   text NOT NULL,
  id       text NOT NULL,
  run_id   text NOT NULL,
  kind     text NOT NULL CHECK (kind IN ('statement-page', 'invoice-file')),
  host     text NOT NULL,
  path     text NOT NULL CHECK (path !~ '[?#]'),
  sha256   text NOT NULL,
  content  text NOT NULL,
  signs    jsonb NOT NULL DEFAULT '[]',    -- lines that read as an instruction or name a bank account
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  FOREIGN KEY (org_id, run_id) REFERENCES browser_runs (org_id, id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['browser_runs', 'browser_steps', 'browser_documents'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON browser_runs, browser_steps, browser_documents TO ledger_app;
GRANT UPDATE (status, reason, result, told, lease_until, wait_until, ended_at) ON browser_runs TO ledger_app;
