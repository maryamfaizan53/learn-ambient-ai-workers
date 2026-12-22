-- Messages to a shop's owner, once per key (step 19). The WhatsApp door (step 20) sends and marks them.
CREATE TABLE IF NOT EXISTS owner_messages (
  seq         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id  text NOT NULL,
  key         text NOT NULL,
  text        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  sent_at     timestamptz,
  UNIQUE (company_id, key)
);
ALTER TABLE owner_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE owner_messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON owner_messages;
CREATE POLICY tenant ON owner_messages USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE (sent_at) ON owner_messages TO ledger_app;
