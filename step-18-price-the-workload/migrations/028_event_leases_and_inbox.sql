-- Step 6: once per event, once per action.
-- event_keys: an event is claimed (processing, with a lease timed on the worker's clock) before any model call, and
-- marked done in the transaction that opens or updates its task. A claim whose lease ran out may be taken again.
ALTER TABLE event_keys ALTER COLUMN task_id DROP NOT NULL;
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'done' CHECK (status IN ('processing', 'done'));
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS lease_until timestamptz;
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 1;
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS done_at timestamptz;
GRANT UPDATE (status, lease_until, attempts, task_id, done_at) ON event_keys TO ledger_app;

-- Action keys: every intended action (a draft, an inbox entry, a notification) carries one, unique per company, so a
-- retry never does it twice. The draft and the owner's inbox entry for a revision are written in one transaction.
ALTER TABLE drafts ADD COLUMN IF NOT EXISTS action_key text;
CREATE UNIQUE INDEX IF NOT EXISTS drafts_action_key ON drafts (org_id, action_key);

CREATE TABLE IF NOT EXISTS inbox_entries (
  org_id      text NOT NULL,
  action_key  text NOT NULL,
  task_id     text,
  revision    integer,
  kind        text NOT NULL CHECK (kind IN ('notification', 'brief', 'follow-up', 'stopped')),
  text        text NOT NULL,
  deliver_at  timestamptz NOT NULL,          -- after quiet hours, unless urgent
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, action_key)
);
ALTER TABLE inbox_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbox_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON inbox_entries;
CREATE POLICY tenant ON inbox_entries USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON inbox_entries TO ledger_app;

-- Scheduled runs: one row per duty and tick that ran, so a catch-up after downtime runs once.
CREATE TABLE IF NOT EXISTS duty_runs (
  org_id    text NOT NULL,
  duty_id   text NOT NULL,
  tick      timestamptz NOT NULL,            -- the scheduled time this run answers (the latest missed tick on catch-up)
  missed    integer NOT NULL DEFAULT 0,      -- ticks it stands in for
  ran_at    timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, duty_id, tick)
);
ALTER TABLE duty_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE duty_runs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON duty_runs;
CREATE POLICY tenant ON duty_runs USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON duty_runs TO ledger_app;

-- The scheduler's last wake per company: ticks up to it were already handled, so after downtime the next wake knows
-- exactly which ticks it missed (and runs only the latest of each duty's).
CREATE TABLE IF NOT EXISTS schedule_wakes (
  org_id     text PRIMARY KEY,
  last_wake  timestamptz NOT NULL
);
ALTER TABLE schedule_wakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_wakes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON schedule_wakes;
CREATE POLICY tenant ON schedule_wakes USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE ON schedule_wakes TO ledger_app;
