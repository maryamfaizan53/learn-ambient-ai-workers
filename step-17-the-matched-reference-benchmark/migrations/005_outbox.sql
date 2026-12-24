-- Outbox and accept-once (step 19). The outbox row is written in the same transaction as the change.
CREATE TABLE IF NOT EXISTS outbox (
  seq         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id  text NOT NULL,
  event_id    uuid NOT NULL DEFAULT gen_random_uuid(),
  type        text NOT NULL,
  payload     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  sent_at     timestamptz,
  UNIQUE (company_id, event_id)
);
CREATE TABLE IF NOT EXISTS processed_events (
  company_id  text NOT NULL,
  consumer    text NOT NULL,
  event_id    text NOT NULL,
  done_at     timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, consumer, event_id)
);
ALTER TABLE outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbox FORCE ROW LEVEL SECURITY;
ALTER TABLE processed_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE processed_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON outbox;
CREATE POLICY tenant ON outbox USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
DROP POLICY IF EXISTS tenant ON processed_events;
CREATE POLICY tenant ON processed_events USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE (sent_at) ON outbox TO ledger_app;
GRANT SELECT, INSERT ON processed_events TO ledger_app;
