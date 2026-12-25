-- Step 8: the inbox. The owner may edit a draft from her inbox (the first text is kept); each person's review of an
-- item is timed from opening it to deciding. A decision here records the choice only: nothing is paid or sent
-- (approvals bound to a revision come in step 11).
ALTER TABLE drafts ADD COLUMN IF NOT EXISTS original_body text;
ALTER TABLE drafts ADD COLUMN IF NOT EXISTS edited_by text;
ALTER TABLE drafts ADD COLUMN IF NOT EXISTS edited_at timestamptz;
GRANT UPDATE (body, original_body, edited_by, edited_at) ON drafts TO ledger_app;

CREATE TABLE IF NOT EXISTS inbox_reviews (
  org_id      text NOT NULL,
  user_id     text NOT NULL,
  task_id     text NOT NULL,
  revision    integer NOT NULL,
  opened_at   timestamptz NOT NULL,
  decided_at  timestamptz,
  choice      text,
  PRIMARY KEY (org_id, user_id, task_id, revision),
  FOREIGN KEY (org_id, task_id, revision) REFERENCES task_revisions (org_id, task_id, revision)
);
ALTER TABLE inbox_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbox_reviews FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON inbox_reviews;
CREATE POLICY tenant ON inbox_reviews USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON inbox_reviews TO ledger_app;
GRANT UPDATE (decided_at, choice) ON inbox_reviews TO ledger_app;
