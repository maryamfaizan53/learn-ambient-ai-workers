-- Deletion lineage (step 30): one row per store per deletion request: what was done, how many rows before and
-- after, and anything that could not be deleted with why. Written by the deletion script as the database
-- owner. Forced RLS with no policy, so the app role (ledger_app) can neither read nor write it.
CREATE TABLE IF NOT EXISTS deletion_lineage (
  seq          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id   text NOT NULL,
  company_id   text NOT NULL,                 -- an opaque id, never a name
  store        text NOT NULL,
  action       text NOT NULL CHECK (action IN ('deleted', 'erased', 'kept', 'not_deletable_here')),
  rows_before  bigint,
  rows_after   bigint,
  note         text,
  at           timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (request_id, store)
);
ALTER TABLE deletion_lineage ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_lineage FORCE ROW LEVEL SECURITY;
