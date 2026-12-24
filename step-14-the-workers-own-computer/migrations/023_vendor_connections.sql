-- Step 45: a company's connection to the books it already uses (QuickBooks Online first). One row per company.
-- Tokens are sealed (AES-GCM, key in a Worker secret) and never leave the server; the row is found only from the
-- verified company. The adapter is used only when the owner has activated it (active = true), after choosing the
-- QuickBooks item udhaar lines go to (an accounting choice the shop's accountant confirms).
CREATE TABLE IF NOT EXISTS vendor_connections (
  company_id    text PRIMARY KEY,
  vendor        text NOT NULL CHECK (vendor IN ('quickbooks-online')),
  realm_id      text NOT NULL,
  item_id       text,
  sealed        text NOT NULL,
  expires_at    timestamptz NOT NULL,
  active        boolean NOT NULL DEFAULT false CHECK (NOT active OR item_id IS NOT NULL),
  connected_by  text NOT NULL,
  connected_at  timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE vendor_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_connections FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON vendor_connections;
CREATE POLICY tenant ON vendor_connections USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE ON vendor_connections TO ledger_app;
