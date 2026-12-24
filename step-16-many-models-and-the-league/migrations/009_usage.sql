-- Usage rows (step 25): one row per job (one owner message, or one month-end close), written by the worker
-- and the Workflow, with a correlation id that the logs carry too. Under forced row-level security.
CREATE TABLE IF NOT EXISTS usage_events (
  seq             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id      text NOT NULL,
  job_id          text NOT NULL,                    -- the WhatsApp message id, the MCP call, or the close's Workflow id
  correlation_id  text NOT NULL,
  kind            text NOT NULL CHECK (kind IN ('entry', 'answer', 'question', 'close', 'other')),
  model           text,                              -- null when no model was called (e.g. a plain "haan")
  tokens_in       integer NOT NULL DEFAULT 0 CHECK (tokens_in >= 0),
  tokens_out      integer NOT NULL DEFAULT 0 CHECK (tokens_out >= 0),
  cost_usd        numeric(12, 6) NOT NULL DEFAULT 0, -- list price; $0 is paid on the free plan
  review_minutes  numeric(6, 2),                     -- the owner's time, when measured
  outcome         text CHECK (outcome IN ('accepted', 'corrected', 'discarded')),
  created_at      timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (company_id, job_id, kind)                  -- a retried job never counts twice
);
ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON usage_events;
CREATE POLICY tenant ON usage_events USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE (outcome, review_minutes) ON usage_events TO ledger_app;
