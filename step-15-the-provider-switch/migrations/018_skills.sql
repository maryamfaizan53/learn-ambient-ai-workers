-- Step 39: per-company skills and who may connect.
-- company_skills: the shop's own rules (founder's "10.a": its udhaar limit and the owner's rules), one row per
-- version. A new version is a draft; only the shop's owner approves it, and only the latest approved version
-- is served over MCP. Rows are never edited after approval (the next version is a new row).
-- connect_rules: which roles may connect the Claude/ChatGPT connector (founder's "11.a": only the owner).
-- No row means the default: owner only.
CREATE TABLE IF NOT EXISTS company_skills (
  company_id    text NOT NULL,
  version       integer NOT NULL CHECK (version > 0),
  udhaar_limit  numeric(14,2) CHECK (udhaar_limit IS NULL OR udhaar_limit > 0),
  rules         jsonb NOT NULL DEFAULT '[]'::jsonb,
  state         text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'approved')),
  created_by    text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp(),
  approved_by   text,
  approved_at   timestamptz,
  PRIMARY KEY (company_id, version),
  CHECK ((state = 'approved') = (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS connect_rules (
  company_id  text PRIMARY KEY,
  roles       text[] NOT NULL CHECK (roles <@ ARRAY['owner', 'staff']::text[] AND 'owner' = ANY (roles)),
  changed_by  text NOT NULL,
  changed_at  timestamptz NOT NULL DEFAULT clock_timestamp()
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['company_skills', 'connect_rules'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (company_id = current_setting(''app.company_id'', true)) WITH CHECK (company_id = current_setting(''app.company_id'', true))', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE ON company_skills TO ledger_app;
GRANT SELECT, INSERT, UPDATE ON connect_rules TO ledger_app;
