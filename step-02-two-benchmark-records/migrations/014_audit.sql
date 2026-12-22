-- Audit log (step 33): what the governed door doesn't see. Sign-ins, member and role changes, approvals by link,
-- exports, deletions and administrator actions: who, which company, what, when. The door's own decisions
-- (door_decisions) stay the audit of actions on the books; this table never copies them.
-- Append-only for the app: ledger_app may INSERT and SELECT, never UPDATE or DELETE. Owner-only reading is
-- enforced in code (the role contract's read_audit). No names, phone numbers or amounts in `detail`.
CREATE TABLE IF NOT EXISTS audit_log (
  seq         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id  text NOT NULL,
  actor       text NOT NULL,                     -- a user id, or system:<process>, or founder:admin
  action      text NOT NULL CHECK (action IN ('sign_in', 'member_added', 'member_removed', 'role_changed',
                                              'approval', 'export', 'deletion', 'admin_action', 'access_review')),
  detail      jsonb NOT NULL DEFAULT '{}'::jsonb,
  at          timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS audit_log_company_at ON audit_log (company_id, at);
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON audit_log;
CREATE POLICY tenant ON audit_log USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON audit_log TO ledger_app;
