-- Step 43: the worker that learns. Three tables, all per company under forced row-level security.
-- experience: one row per finished assignment (today: an udhaar proposal the owner answered), with what the worker
--   proposed, what the owner did (accepted, corrected, rejected), cost and the correlation id (the proposal id).
-- lesson_candidates: lessons the weekly Dream run proposes from that company's experience, each with its evidence.
--   Dream writes here only. A candidate reaches memory only after the evaluation gate passes it AND a person approves it.
-- memory: approved lessons, versioned, with provenance (the candidate and its evidence). Scope is ALWAYS one company:
--   the founder's rule is that a customer's records never become shared knowledge; a way of working that recurs
--   goes to the expert as a KSoR draft instead ("needs_expert"), never straight into anyone's memory.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS experience (
  company_id      text NOT NULL,
  id              text NOT NULL,                     -- the correlation id: the proposal id, so a retry records once
  kind            text NOT NULL CHECK (kind IN ('udhaar_proposal')),
  input           jsonb NOT NULL,                    -- what the worker had: the name as written, kind, amount, its match
  outcome         text NOT NULL CHECK (outcome IN ('accepted', 'corrected', 'rejected')),
  correction      jsonb,                             -- what the owner did instead, when corrected
  cost_usd        numeric(12,6),
  created_at      timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, id)
);
CREATE TABLE IF NOT EXISTS lesson_candidates (
  company_id      text NOT NULL,
  id              text NOT NULL,
  text            text NOT NULL CHECK (char_length(text) BETWEEN 10 AND 300),
  evidence        text[] NOT NULL CHECK (cardinality(evidence) >= 1),   -- experience ids
  proposed_by     text NOT NULL,                     -- the model id that proposed it
  state           text NOT NULL DEFAULT 'proposed' CHECK (state IN ('proposed', 'passed', 'failed', 'needs_expert', 'approved', 'rejected')),
  gate            jsonb,                             -- the gate's result: code checks, held-out score, judge verdict
  created_at      timestamptz NOT NULL DEFAULT clock_timestamp(),
  decided_by      text,
  decided_at      timestamptz,
  PRIMARY KEY (company_id, id)
);
CREATE TABLE IF NOT EXISTS memory (
  company_id      text NOT NULL,
  id              text NOT NULL,
  version         integer NOT NULL CHECK (version > 0),
  text            text NOT NULL,
  embedding       vector(1024),
  scope           text NOT NULL DEFAULT 'company' CHECK (scope = 'company'),
  candidate_id    text NOT NULL,
  evidence        text[] NOT NULL,
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
  approved_by     text NOT NULL,
  approved_at     timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, id, version),
  FOREIGN KEY (company_id, candidate_id) REFERENCES lesson_candidates (company_id, id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['experience', 'lesson_candidates', 'memory'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (company_id = current_setting(''app.company_id'', true)) WITH CHECK (company_id = current_setting(''app.company_id'', true))', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON experience TO ledger_app;
GRANT SELECT, INSERT, UPDATE ON lesson_candidates TO ledger_app;
GRANT SELECT, INSERT, UPDATE ON memory TO ledger_app;
