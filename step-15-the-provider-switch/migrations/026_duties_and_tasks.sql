-- Step 4: the commitments the worker keeps, in the business record (never only in the runtime's session).
-- Every row carries org_id and sits under the same forced row-level security as the books: the tenant is set per
-- transaction (app.company_id) from the signed-in identity. Only src/records/ writes these tables.
CREATE TABLE IF NOT EXISTS duties (
  org_id       text NOT NULL,
  id           text NOT NULL,                       -- e.g. watch-bills
  instruction  text NOT NULL,                       -- the standing instruction, in the owner's words
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, id)
);
CREATE TABLE IF NOT EXISTS tasks (
  org_id            text NOT NULL,
  id                text NOT NULL,
  duty              text NOT NULL,
  title             text NOT NULL,
  status            text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'decided', 'closed')),
  current_revision  integer NOT NULL DEFAULT 1 CHECK (current_revision >= 1),
  created_at        timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, id)
);
-- One event becomes at most one task: the event's key (a Message-ID, a bank row ID) is claimed in the same
-- transaction that writes the task and its first revision.
CREATE TABLE IF NOT EXISTS event_keys (
  org_id    text NOT NULL,
  key       text NOT NULL,
  duty      text NOT NULL,
  task_id   text NOT NULL,
  seen_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, key),
  FOREIGN KEY (org_id, task_id) REFERENCES tasks (org_id, id)
);
CREATE TABLE IF NOT EXISTS task_revisions (
  org_id       text NOT NULL,
  task_id      text NOT NULL,
  revision     integer NOT NULL CHECK (revision >= 1),
  reason       text NOT NULL,                       -- why this revision exists (the event that changed it)
  options      jsonb NOT NULL DEFAULT '[]',         -- verified options, with their figures and sources
  rejected     jsonb NOT NULL DEFAULT '[]',         -- proposed options code dropped, each with its reason
  flags        jsonb NOT NULL DEFAULT '[]',
  notify       boolean NOT NULL DEFAULT false,      -- does this revision interrupt the owner?
  notified_at  timestamptz,                         -- set once, by a claim; a restart never notifies twice
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, task_id, revision),
  FOREIGN KEY (org_id, task_id) REFERENCES tasks (org_id, id)
);
CREATE TABLE IF NOT EXISTS drafts (
  org_id      text NOT NULL,
  id          text NOT NULL,
  task_id     text NOT NULL,
  revision    integer NOT NULL,
  recipient   text NOT NULL,
  body        text NOT NULL,
  status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'withdrawn')),  -- sending comes in step 11
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, task_id, revision, recipient),
  FOREIGN KEY (org_id, task_id, revision) REFERENCES task_revisions (org_id, task_id, revision)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['duties', 'tasks', 'event_keys', 'task_revisions', 'drafts'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON duties, tasks, event_keys, task_revisions, drafts TO ledger_app;
GRANT UPDATE (status, current_revision) ON tasks TO ledger_app;
GRANT UPDATE (notified_at) ON task_revisions TO ledger_app;
GRANT UPDATE (status) ON drafts TO ledger_app;
