-- Step 11: approvals bound to exactly what the owner saw, standing grants, and the actions they authorised. The app role
-- can't change what was approved, only mark it used. An action can't exist without an approval or a grant, one approval
-- authorises at most one action, and one revision of a task has at most one live action of each kind.
CREATE TABLE IF NOT EXISTS approvals (
  org_id       text NOT NULL,
  id           text NOT NULL,
  duty         text NOT NULL,
  task_id      text NOT NULL,
  revision     integer NOT NULL,
  option_id    text NOT NULL,
  action       text NOT NULL,
  params       jsonb NOT NULL,                 -- exactly what was shown
  sources      jsonb NOT NULL,                 -- [[source ID, digest], ...]: the versions behind it
  hash         text NOT NULL,                  -- over all of the above and the company
  approved_by  text NOT NULL,                  -- the verified user who clicked
  approved_at  timestamptz NOT NULL,
  expires_at   timestamptz NOT NULL,
  used_at      timestamptz,
  closed_at    timestamptz,                    -- ended without being used: it expired and she approved again, or she said no
  seq          bigserial,
  PRIMARY KEY (org_id, id),
  CHECK (expires_at > approved_at),
  FOREIGN KEY (org_id, task_id, revision) REFERENCES task_revisions (org_id, task_id, revision)
);
-- One open approval of one hash: a double click approves once.
CREATE UNIQUE INDEX IF NOT EXISTS approvals_one_open ON approvals (org_id, hash) WHERE used_at IS NULL AND closed_at IS NULL;

CREATE TABLE IF NOT EXISTS standing_grants (
  org_id      text NOT NULL,
  id          text NOT NULL,
  duty        text NOT NULL,
  action      text NOT NULL,
  max_amount_pkr integer NOT NULL CHECK (max_amount_pkr > 0),
  max_per_day integer NOT NULL CHECK (max_per_day > 0),
  granted_by  text NOT NULL,
  granted_at  timestamptz NOT NULL,
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,
  PRIMARY KEY (org_id, id),
  CHECK (expires_at > granted_at)
);

CREATE TABLE IF NOT EXISTS authorised_actions (
  org_id       text NOT NULL,
  id           text NOT NULL,
  action_key   text NOT NULL,                  -- task, revision and action: what the sandbox is asked to do at most once
  approval_id  text,
  grant_id     text,
  duty         text NOT NULL,
  task_id      text NOT NULL,
  revision     integer NOT NULL,
  option_id    text NOT NULL,
  action       text NOT NULL,
  params       jsonb NOT NULL,
  hash         text NOT NULL,
  status       text NOT NULL DEFAULT 'acting' CHECK (status IN ('acting', 'done', 'unknown', 'refused', 'cancelled', 'mismatch')),
  receipt      jsonb,
  note         text,
  authorised_at timestamptz NOT NULL,
  tried_at     timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  CHECK ((approval_id IS NULL) <> (grant_id IS NULL)),
  CHECK (status <> 'done' OR receipt IS NOT NULL),
  FOREIGN KEY (org_id, approval_id) REFERENCES approvals (org_id, id),
  FOREIGN KEY (org_id, grant_id) REFERENCES standing_grants (org_id, id),
  UNIQUE (org_id, approval_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS authorised_actions_once ON authorised_actions (org_id, action_key) WHERE status NOT IN ('refused', 'cancelled');

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['approvals', 'standing_grants', 'authorised_actions'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON approvals, standing_grants, authorised_actions TO ledger_app;
GRANT USAGE ON SEQUENCE approvals_seq_seq TO ledger_app;
GRANT UPDATE (used_at, closed_at) ON approvals TO ledger_app;
GRANT UPDATE (revoked_at) ON standing_grants TO ledger_app;
GRANT UPDATE (status, receipt, note, tried_at) ON authorised_actions TO ledger_app;
