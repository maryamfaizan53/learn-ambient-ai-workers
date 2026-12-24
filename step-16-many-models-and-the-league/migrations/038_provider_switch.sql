-- Step 15: which model providers a company's data may go to, which key each uses, which model each kind of work runs on,
-- and a checkpoint every time that model changes. The app may read all four and write two: her policy, in the name of the
-- person who answers for the worker, and checkpoints. Routes and key references are Ledger Desk's, set by the database owner.

-- The newest row counts. No row: no provider may be used.
CREATE TABLE IF NOT EXISTS provider_policies (
  org_id   text NOT NULL,
  seq      bigserial,
  allowed  jsonb NOT NULL CHECK (jsonb_typeof(allowed) = 'array'),   -- provider names; [] = none
  set_by   text NOT NULL,
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);

-- The NAME of the key a company's requests use at a provider, never its value: an alias in AI Gateway, or a Worker secret.
-- A rotation adds a version; the highest one counts, and if that one is revoked there is no key (never an older one).
CREATE TABLE IF NOT EXISTS provider_key_refs (
  org_id    text NOT NULL,
  provider  text NOT NULL,
  version   integer NOT NULL CHECK (version > 0),
  owner     text NOT NULL CHECK (owner IN ('ledger-desk', 'customer')),
  ref       text NOT NULL CHECK (ref ~ '^[A-Za-z0-9_-]{3,160}$'),
  set_at    timestamptz NOT NULL,
  revoked_at timestamptz,
  why       text,
  PRIMARY KEY (org_id, provider, version),
  -- A key a customer brought carries that customer's name, whoever wrote the row.
  CHECK (owner <> 'customer' OR ref LIKE org_id || '--%' OR ref LIKE 'KEY_' || upper(replace(org_id, '-', '_')) || '__%')
);

-- The model for each kind of work, in order: the first is the route, the rest may stand in when it isn't allowed or able.
CREATE TABLE IF NOT EXISTS duty_routes (
  org_id  text NOT NULL,
  seq     bigserial,
  route   text NOT NULL,
  refs    jsonb NOT NULL,                              -- [{provider, modelId}, ...]
  at      timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);

-- What crossed from one model to the next: references to checked work, never what the old model wrote.
CREATE TABLE IF NOT EXISTS model_checkpoints (
  org_id    text NOT NULL,
  route     text NOT NULL,
  seq       integer NOT NULL CHECK (seq > 0),
  duty      text NOT NULL,                             -- the standing duty this work belongs to
  from_ref  jsonb,                                     -- null: the first model this work ran on
  to_ref    jsonb NOT NULL,
  work      jsonb NOT NULL,                            -- [{task, revision, status, options, sources}, ...]
  approvals_ended integer NOT NULL DEFAULT 0,
  at        timestamptz NOT NULL,
  PRIMARY KEY (org_id, route, seq)
);

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['provider_policies', 'provider_key_refs', 'duty_routes', 'model_checkpoints'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
DROP POLICY IF EXISTS set_by_the_owner ON provider_policies;
CREATE POLICY set_by_the_owner ON provider_policies AS RESTRICTIVE FOR INSERT
  WITH CHECK (set_by = (SELECT p.accountable->>'userId' FROM worker_principals p WHERE p.org_id = provider_policies.org_id));
GRANT SELECT ON provider_policies, provider_key_refs, duty_routes, model_checkpoints TO ledger_app;
GRANT INSERT ON provider_policies, model_checkpoints TO ledger_app;
GRANT USAGE ON SEQUENCE provider_policies_seq_seq TO ledger_app;
