-- The door's own records (step 18, founder's yes 13 Dec 2026): waiting proposals, an append-only decision log,
-- and the reply given to each owner message. Forced RLS like the rest; ledger_app may not delete decisions.
CREATE TABLE IF NOT EXISTS udhaar_proposals (
  company_id  text NOT NULL,
  id          text NOT NULL,
  message_id  text NOT NULL,
  name        text NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('udhaar', 'repayment')),
  amount      numeric(14,2) NOT NULL CHECK (amount > 0),
  match       jsonb NOT NULL,
  state       text NOT NULL CHECK (state IN ('pending', 'posted', 'discarded', 'unknown')),
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  PRIMARY KEY (company_id, id),
  UNIQUE (company_id, message_id)
);
CREATE TABLE IF NOT EXISTS door_decisions (
  seq         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id  text NOT NULL,
  at          timestamptz NOT NULL,
  operation   text NOT NULL,
  user_id     text NOT NULL,
  outcome     text NOT NULL,
  reason      text,
  ref         text
);
CREATE TABLE IF NOT EXISTS door_replies (
  company_id  text NOT NULL,
  message_id  text NOT NULL,
  reply       text NOT NULL,
  PRIMARY KEY (company_id, message_id)
);

ALTER TABLE udhaar_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_proposals FORCE ROW LEVEL SECURITY;
ALTER TABLE door_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE door_decisions FORCE ROW LEVEL SECURITY;
ALTER TABLE door_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE door_replies FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant ON udhaar_proposals;
CREATE POLICY tenant ON udhaar_proposals USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
DROP POLICY IF EXISTS tenant ON door_decisions;
CREATE POLICY tenant ON door_decisions USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
DROP POLICY IF EXISTS tenant ON door_replies;
CREATE POLICY tenant ON door_replies USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));

GRANT SELECT, INSERT, UPDATE (state) ON udhaar_proposals TO ledger_app;
GRANT SELECT, INSERT ON door_decisions, door_replies TO ledger_app;
