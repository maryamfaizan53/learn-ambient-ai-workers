-- Step 3: the outbound request log. One row per request that leaves for a model provider, written by the model port
-- alone: inserted (status 'sent') before the request leaves, completed when it returns, so a crash leaves a trace.
-- What it records is where data went, never the prompt or the answer. Under forced row-level security.
CREATE TABLE IF NOT EXISTS outbound_requests (
  id              text PRIMARY KEY,                  -- the port's request id, also sent to the provider as a header
  company_id      text NOT NULL,
  duty            text NOT NULL,
  provider        text NOT NULL,
  model_id        text NOT NULL,
  status          text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'ok', 'error', 'timeout', 'refused')),
  tokens_in       integer NOT NULL DEFAULT 0 CHECK (tokens_in >= 0),
  tokens_out      integer NOT NULL DEFAULT 0 CHECK (tokens_out >= 0),
  cost_usd        numeric(12, 6) NOT NULL DEFAULT 0,
  error           text,
  sent_at         timestamptz NOT NULL DEFAULT clock_timestamp(),
  finished_at     timestamptz
);
CREATE INDEX IF NOT EXISTS outbound_requests_by_provider ON outbound_requests (company_id, provider, sent_at);
ALTER TABLE outbound_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbound_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON outbound_requests;
CREATE POLICY tenant ON outbound_requests USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, UPDATE (status, tokens_in, tokens_out, cost_usd, error, finished_at) ON outbound_requests TO ledger_app;
