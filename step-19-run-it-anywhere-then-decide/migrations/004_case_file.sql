-- The case file (SSoR), step 19. One matter per shop and period; records are append-only.
-- Append-only is enforced by grants: ledger_app gets SELECT and INSERT only, never UPDATE or DELETE.
CREATE TABLE IF NOT EXISTS matters (
  company_id  text NOT NULL,
  id          text NOT NULL,                 -- stable, e.g. udhaar-close:2026-12
  kind        text NOT NULL,
  opened_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, id)
);
CREATE TABLE IF NOT EXISTS case_records (
  seq          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id   text NOT NULL,
  id           text NOT NULL,
  matter_id    text NOT NULL,
  type         text NOT NULL CHECK (type IN ('episode', 'claim', 'decision')),
  origin       text NOT NULL CHECK (origin IN ('observed', 'confirmed', 'reported', 'inferred')),
  body         jsonb NOT NULL,
  valid_at     timestamptz NOT NULL,                          -- when it was true
  recorded_at  timestamptz NOT NULL DEFAULT clock_timestamp(), -- when we recorded it (set by the database)
  supersedes   text,
  recorded_by  text NOT NULL,
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, matter_id) REFERENCES matters (company_id, id)
);
ALTER TABLE matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE matters FORCE ROW LEVEL SECURITY;
ALTER TABLE case_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON matters;
CREATE POLICY tenant ON matters USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
DROP POLICY IF EXISTS tenant ON case_records;
CREATE POLICY tenant ON case_records USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON matters, case_records TO ledger_app;
