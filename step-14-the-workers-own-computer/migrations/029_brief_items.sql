-- Step 7: an event that matters but can wait is kept for the next brief, never sent on its own. It is written in the
-- transaction that marks its event done, so it is kept once and never lost. briefed_at is set when a brief takes it.
CREATE TABLE IF NOT EXISTS brief_items (
  org_id      text NOT NULL,
  event_key   text NOT NULL,
  duty        text NOT NULL,
  class       text NOT NULL,
  summary     text NOT NULL,
  source_id   text NOT NULL,
  arrived_at  timestamptz NOT NULL,
  briefed_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, event_key)
);
ALTER TABLE brief_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE brief_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON brief_items;
CREATE POLICY tenant ON brief_items USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON brief_items TO ledger_app;
GRANT UPDATE (briefed_at) ON brief_items TO ledger_app;
