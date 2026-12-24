-- Step 37: getting paid. One plan (founder, "7.a": Rs 500 a month), paid through JazzCash or Easypaisa
-- ("6. jazzcash or easypesa"); unpaid shops get 7 days' grace, then can read but not start new work ("8.b").
-- A shop with no billing row is a pilot shop and is not charged (stated, not hidden: see pricing.md).
CREATE TABLE IF NOT EXISTS billing_accounts (
  company_id  text PRIMARY KEY,
  plan        text NOT NULL DEFAULT 'monthly-500' CHECK (plan IN ('monthly-500')),
  paid_until  date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- One row per payment the processor confirmed; the processor's reference makes a repeated webhook harmless.
CREATE TABLE IF NOT EXISTS payments (
  seq           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    text NOT NULL,
  provider      text NOT NULL CHECK (provider IN ('jazzcash', 'easypaisa', 'manual')),
  provider_ref  text NOT NULL,
  amount        numeric(12,2) NOT NULL CHECK (amount > 0),
  currency      text NOT NULL DEFAULT 'PKR' CHECK (currency = 'PKR'),
  months        integer NOT NULL CHECK (months BETWEEN 1 AND 12),
  paid_at       timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (company_id, provider, provider_ref)
);
-- A shop disputes a result; an upheld dispute gives a credit and marks the result rejected (never charged).
CREATE TABLE IF NOT EXISTS disputes (
  seq         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id  text NOT NULL,
  job_id      text NOT NULL,
  reason      text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 200),
  state       text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'upheld', 'rejected')),
  credit      numeric(12,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  decided_at  timestamptz,
  UNIQUE (company_id, job_id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['billing_accounts', 'payments', 'disputes'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (company_id = current_setting(''app.company_id'', true)) WITH CHECK (company_id = current_setting(''app.company_id'', true))', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE ON billing_accounts TO ledger_app;
GRANT SELECT, INSERT ON payments TO ledger_app;
GRANT SELECT, INSERT, UPDATE ON disputes TO ledger_app;
