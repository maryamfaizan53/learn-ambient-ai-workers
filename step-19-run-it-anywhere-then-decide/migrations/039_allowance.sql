-- Step 18: the month's checks for each customer. A check is one item the worker may ask a model about. Every check is a row,
-- written before the model is asked, so a restart counts it once and can't set the count back.
CREATE TABLE IF NOT EXISTS customer_allowances (
  org_id      text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  monitoring  integer NOT NULL CHECK (monitoring >= 0),
  email       integer NOT NULL CHECK (email >= 0),
  set_by      text NOT NULL CHECK (set_by NOT LIKE 'worker:%'),
  at          timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);
CREATE TABLE IF NOT EXISTS allowance_uses (
  org_id    text NOT NULL,
  item_key  text NOT NULL,                  -- the event or the scheduled run: counted once, however often it is tried
  period    text NOT NULL CHECK (period ~ '^\d{4}-\d{2}$'),
  kind      text NOT NULL CHECK (kind IN ('monitoring', 'email')),
  over      boolean NOT NULL,               -- past the limit, and done because code found it urgent
  why       text,
  at        timestamptz NOT NULL,
  PRIMARY KEY (org_id, item_key),
  CHECK (NOT over OR why IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS allowance_uses_month ON allowance_uses (org_id, period, kind);
-- More checks for one month: only the owner's own yes, with the price she saw.
CREATE TABLE IF NOT EXISTS allowance_extras (
  org_id       text NOT NULL,
  id           text NOT NULL,
  period       text NOT NULL CHECK (period ~ '^\d{4}-\d{2}$'),
  monitoring   integer NOT NULL CHECK (monitoring >= 0),
  email        integer NOT NULL CHECK (email >= 0),
  fee_pkr      numeric(12,2) NOT NULL CHECK (fee_pkr >= 0),
  approved_by  text NOT NULL CHECK (approved_by NOT LIKE 'worker:%'),
  at           timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
-- Monitoring is an add-on to the plan of step 37 of the first part. A shop with no billing row is a pilot shop and has it.
ALTER TABLE billing_accounts ADD COLUMN IF NOT EXISTS monitoring boolean NOT NULL DEFAULT false;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['customer_allowances', 'allowance_uses', 'allowance_extras'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
-- The app reads a customer's allowance and can't change it; a use is added and never edited or removed.
GRANT SELECT ON customer_allowances TO ledger_app;
GRANT SELECT, INSERT ON allowance_uses, allowance_extras TO ledger_app;
