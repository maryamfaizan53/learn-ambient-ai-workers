-- Step 10: the worker's own identity. One principal per company (never a person's account), an append-only record of
-- what it did, the money it spent, the email it sent, and the work that waits at a limit. All under forced row-level
-- security. The app role may only READ a principal: the worker can't rename itself or add a recipient, and only the
-- owner sets its limits (spending_limits). The database owner loads principals (scripts/identity-seed.ts).
CREATE TABLE IF NOT EXISTS worker_principals (
  org_id       text PRIMARY KEY,
  id           text NOT NULL CHECK (id LIKE 'worker:%'),   -- never a user ID
  name         text NOT NULL,
  accountable  jsonb NOT NULL,                             -- the person who answers for it: {userId, name, email}
  address      text UNIQUE,                                -- its own email address; null until one is chosen
  recipients   jsonb NOT NULL DEFAULT '[]',                -- the verified addresses it may write to in this step
  key_refs     jsonb NOT NULL DEFAULT '{}',                -- service -> the NAME of a secret, never its value
  limits       jsonb NOT NULL,                             -- {task_usd, duty_day_usd, company_month_usd}
  status       text NOT NULL DEFAULT 'on' CHECK (status IN ('on', 'off')),
  UNIQUE (org_id, id)
);

-- One row per consequential action, written in the transaction of the action's effect. INSERT only: never changed.
CREATE TABLE IF NOT EXISTS activity_records (
  org_id        text NOT NULL,
  action_key    text NOT NULL,                             -- a retry writes the action once
  principal_id  text NOT NULL,
  action        text NOT NULL,
  duty          text NOT NULL,
  task_id       text,
  revision      integer,
  source_id     text,
  approval      text,                                      -- whose approval, from step 11; null = none was needed
  spend_key     text,                                      -- the task whose spending this action carries
  cost_usd      numeric(12, 6) NOT NULL DEFAULT 0,         -- spent on that task since its last action
  detail        text NOT NULL,
  at            timestamptz NOT NULL,                      -- the worker's clock
  seq           bigserial,
  PRIMARY KEY (org_id, action_key),
  FOREIGN KEY (org_id, principal_id) REFERENCES worker_principals (org_id, id)
);

-- The meter. A row is reserved at the most the call can cost before it leaves, and settled at what it did cost. A row
-- that is never settled (a crash, a timeout) keeps counting at its reserve.
CREATE TABLE IF NOT EXISTS spend_entries (
  org_id        text NOT NULL,
  id            text NOT NULL,
  duty          text NOT NULL,
  spend_key     text,
  kind          text NOT NULL CHECK (kind IN ('model', 'service')),
  service       text NOT NULL,
  reserved_usd  numeric(12, 6) NOT NULL CHECK (reserved_usd >= 0),
  cost_usd      numeric(12, 6) CHECK (cost_usd >= 0),
  at            timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS spend_entries_at ON spend_entries (org_id, at);

-- Email the worker sends. The row is written before the send; 'sending' with no outcome is never sent again blindly.
CREATE TABLE IF NOT EXISTS worker_emails (
  org_id      text NOT NULL,
  action_key  text NOT NULL,
  task_id     text,
  revision    integer,
  from_address text NOT NULL,
  to_address  text NOT NULL,
  subject     text NOT NULL,
  body        text NOT NULL,
  status      text NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'failed', 'unknown')),
  provider_id text,
  error       text,
  at          timestamptz NOT NULL,
  PRIMARY KEY (org_id, action_key)
);

-- What was written to the worker's address, as it arrived, and when the owner's copy of it left.
CREATE TABLE IF NOT EXISTS received_emails (
  org_id       text NOT NULL,
  message_id   text NOT NULL,
  source_id    text NOT NULL,
  from_address text,                                       -- the address it claims
  verified     boolean NOT NULL,                           -- DMARC passed, by Cloudflare's own check
  subject      text NOT NULL,
  body         text NOT NULL,
  at           timestamptz NOT NULL,
  copied_at    timestamptz,                                -- null: no copy went (not verified, her own mail, or it failed)
  PRIMARY KEY (org_id, message_id)
);

-- The limits the owner set; the newest row counts, and none means the principal's starting limits. INSERT only.
CREATE TABLE IF NOT EXISTS spending_limits (
  org_id  text NOT NULL,
  seq     bigserial,
  limits  jsonb NOT NULL,                                  -- {task_usd, duty_day_usd, company_month_usd}
  set_by  text NOT NULL,
  at      timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);

-- Events that wait because a limit was reached or the worker is switched off: the signed envelope, taken up again
-- when there is room.
CREATE TABLE IF NOT EXISTS waiting_work (
  org_id      text NOT NULL,
  event_key   text NOT NULL,
  envelope    text NOT NULL,                               -- as it was signed: jsonb would reorder its keys and break the signature
  why         text NOT NULL,
  since       timestamptz NOT NULL,
  resumed_at  timestamptz,
  PRIMARY KEY (org_id, event_key)
);

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['worker_principals', 'activity_records', 'spend_entries', 'worker_emails', 'received_emails', 'spending_limits', 'waiting_work'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
-- Only in the name of the person who answers for the worker, whatever the code above it does.
DROP POLICY IF EXISTS set_by_the_owner ON spending_limits;
CREATE POLICY set_by_the_owner ON spending_limits AS RESTRICTIVE FOR INSERT
  WITH CHECK (set_by = (SELECT p.accountable->>'userId' FROM worker_principals p WHERE p.org_id = spending_limits.org_id));
GRANT SELECT ON worker_principals TO ledger_app;
GRANT SELECT, INSERT ON activity_records, spend_entries, worker_emails, received_emails, spending_limits, waiting_work TO ledger_app;
GRANT USAGE ON SEQUENCE activity_records_seq_seq, spending_limits_seq_seq TO ledger_app;
GRANT UPDATE (copied_at) ON received_emails TO ledger_app;
GRANT UPDATE (cost_usd) ON spend_entries TO ledger_app;
GRANT UPDATE (status, provider_id, error) ON worker_emails TO ledger_app;
GRANT UPDATE (resumed_at, why) ON waiting_work TO ledger_app;

-- Each task's cost is on its record, written with its revisions from the meter.
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS cost_usd numeric(12, 6) NOT NULL DEFAULT 0;
GRANT UPDATE (cost_usd) ON tasks TO ledger_app;
