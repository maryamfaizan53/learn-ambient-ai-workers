-- Feedback intake (step 26): bugs, requests, praise and confusion from pilot shops, as structured items.
-- No names, phone numbers or contact details: the description is checked in code and capped at 280 letters.
-- Lives in production, never in Git. Under forced row-level security like every other table.
CREATE TABLE IF NOT EXISTS feedback_items (
  seq             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id      text NOT NULL,
  kind            text NOT NULL CHECK (kind IN ('bug', 'request', 'praise', 'confusion')),
  correlation_id  text,                                  -- the job it is about, when known
  description     text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 280),
  source          text NOT NULL CHECK (source IN ('owner', 'staff', 'founder')),
  created_at      timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE feedback_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON feedback_items;
CREATE POLICY tenant ON feedback_items USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON feedback_items TO ledger_app;
