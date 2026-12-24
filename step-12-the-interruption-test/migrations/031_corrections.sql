-- Step 9: corrections the owner confirmed. One row per correction, per company AND per person: the row-level policy
-- needs both settings, so another member of the same company can't read or change it. A row is written only by
-- src/memory/ (check-architecture.sh), from words the person said while signed in; nothing that reads outside text can
-- reach this table. Forgetting deletes the row: no copy is kept, only its ID in the inbox history it already changed.
CREATE TABLE IF NOT EXISTS corrections (
  org_id        text NOT NULL,
  user_id       text NOT NULL,
  id            text NOT NULL,
  rule          jsonb NOT NULL,                       -- the constraint code applies (src/memory/schema.ts)
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active')),
  scope         jsonb,                                -- chosen by the person when they confirm; null until then
  words         text NOT NULL CHECK (char_length(words) BETWEEN 1 AND 500),
  said_via      text NOT NULL CHECK (said_via IN ('inbox', 'chat')),
  message_id    text NOT NULL,                        -- which message of theirs it came from
  said_at       timestamptz NOT NULL,
  task_id       text,                                 -- the item on screen when they said it
  invoice       text,
  supplier      text,
  confirmed_at  timestamptz,
  expires_at    timestamptz,
  replay        jsonb,                                -- what it would have changed on earlier cases, as shown to them
  PRIMARY KEY (org_id, user_id, id),
  CHECK (status = 'pending' OR (scope IS NOT NULL AND confirmed_at IS NOT NULL AND expires_at IS NOT NULL AND replay IS NOT NULL))
);
ALTER TABLE corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE corrections FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_person ON corrections;
CREATE POLICY tenant_person ON corrections
  USING (org_id = current_setting('app.company_id', true) AND user_id = current_setting('app.user_id', true))
  WITH CHECK (org_id = current_setting('app.company_id', true) AND user_id = current_setting('app.user_id', true));
GRANT SELECT, INSERT, DELETE ON corrections TO ledger_app;
GRANT UPDATE (status, scope, confirmed_at, expires_at, replay) ON corrections TO ledger_app;

-- When the owner said yes to a duty's version. An alert time she set is kept 90 days from then (src/duties/alert-time.ts).
-- A version applied before this column counts from when it was written.
ALTER TABLE duty_versions ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
GRANT UPDATE (confirmed_at) ON duty_versions TO ledger_app;
