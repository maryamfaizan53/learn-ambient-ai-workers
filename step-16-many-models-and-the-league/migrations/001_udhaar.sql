-- Slice 2 (udhaar): Ledger Desk's own records. Forced row-level security: every row carries its company,
-- and the database itself hides other companies' rows. The company is set per transaction by the app
-- (set_config('app.company_id', ..., true)) from the verified sign-in, never from input.
CREATE TABLE IF NOT EXISTS customers (
  id          uuid NOT NULL DEFAULT gen_random_uuid(),
  company_id  text NOT NULL,
  name        text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  UNIQUE (company_id, id)
);

CREATE TABLE IF NOT EXISTS udhaar_movements (
  company_id   text NOT NULL,
  idem_key     text NOT NULL,                 -- the owner's message id
  customer_id  uuid NOT NULL,
  kind         text NOT NULL CHECK (kind IN ('udhaar', 'repayment')),
  amount       numeric(14,2) NOT NULL CHECK (amount > 0),
  currency     char(3) NOT NULL DEFAULT 'PKR' CHECK (currency = 'PKR'),
  at           timestamptz NOT NULL,
  PRIMARY KEY (company_id, idem_key),         -- posts once per company and message
  FOREIGN KEY (company_id, customer_id) REFERENCES customers (company_id, id)
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;
ALTER TABLE udhaar_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_movements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant ON customers;
CREATE POLICY tenant ON customers
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

DROP POLICY IF EXISTS tenant ON udhaar_movements;
CREATE POLICY tenant ON udhaar_movements
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));
