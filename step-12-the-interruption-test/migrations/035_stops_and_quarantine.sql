-- Step 12: what stopped, and what was put aside. A stop is a row, read before every run and every action, so a restart
-- can't forget it. The worker writes stops and can't lift one: only a person can (the check on lifted_by), or its own end.
CREATE TABLE IF NOT EXISTS stop_records (
  org_id     text NOT NULL,
  id         text NOT NULL,
  scope      text NOT NULL CHECK (scope IN ('connector', 'spending', 'approver')),
  target     text NOT NULL,                 -- the source, the limit and its period, or the person
  duty       text,                          -- null: every duty at this company
  why        text NOT NULL,
  detail     jsonb NOT NULL DEFAULT '{}',
  set_by     text NOT NULL,                 -- worker:..., auth:... or a person
  at         timestamptz NOT NULL,
  until      timestamptz,                   -- a spending stop ends with its day or month
  lifted_at  timestamptz,
  lifted_by  text,
  PRIMARY KEY (org_id, id),
  CHECK ((lifted_at IS NULL) = (lifted_by IS NULL)),
  CHECK (lifted_by IS NULL OR lifted_by NOT LIKE 'worker:%'),
  CHECK (scope <> 'approver' OR lifted_at IS NULL)  -- an approval made before a person was removed never counts again
);
-- One open stop for one thing; an approver may be removed more than once.
CREATE UNIQUE INDEX IF NOT EXISTS stop_records_one_open ON stop_records (org_id, scope, target, COALESCE(duty, '')) WHERE lifted_at IS NULL AND scope <> 'approver';

-- An item that looked hostile. Its own words stay at the source; here is why it was held and which warning told of it.
CREATE TABLE IF NOT EXISTS quarantined_items (
  org_id     text NOT NULL,
  event_key  text NOT NULL,
  source_id  text NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('message', 'bank_row', 'document_change', 'calendar_change')),
  origin     text NOT NULL,                 -- the sender's domain, or the source
  signs      jsonb NOT NULL,
  bills      jsonb NOT NULL,                -- bills in the owner's own books it names
  day        date NOT NULL,
  warning    text NOT NULL,                 -- the action key of the warning that covers it
  held_at    timestamptz NOT NULL,
  PRIMARY KEY (org_id, event_key)
);

-- A scheduled run is a lease: a worker killed in the middle never says it ended, and a later wake takes the run up again.
ALTER TABLE duty_runs ADD COLUMN IF NOT EXISTS lease_until timestamptz;
ALTER TABLE duty_runs ADD COLUMN IF NOT EXISTS ended_at timestamptz;
ALTER TABLE duty_runs ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 1;
UPDATE duty_runs SET ended_at = ran_at WHERE lease_until IS NULL AND ended_at IS NULL; -- runs from before this step
GRANT UPDATE (lease_until, ended_at, attempts) ON duty_runs TO ledger_app;

-- A warning is its own kind of entry: her phone is told, and it belongs to no task.
ALTER TABLE inbox_entries DROP CONSTRAINT IF EXISTS inbox_entries_kind_check;
ALTER TABLE inbox_entries ADD CONSTRAINT inbox_entries_kind_check CHECK (kind IN ('notification', 'brief', 'follow-up', 'stopped', 'warning'));

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['stop_records', 'quarantined_items'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON stop_records, quarantined_items TO ledger_app;
GRANT UPDATE (lifted_at, lifted_by) ON stop_records TO ledger_app;
