-- Search by meaning (step 32): a shop's own documents (an expense policy, an accountant's note),
-- split into passages with a 1,024-dimension embedding, under forced row-level security like every
-- other table; and the expert's approved knowledge (KSoR documents that `ksor build` admitted),
-- the same for every shop, which the app role can read but never write.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  company_id   text NOT NULL,
  doc_id       text NOT NULL,
  title        text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  sha256       text NOT NULL,                       -- the same upload twice is one document
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (company_id, doc_id),
  UNIQUE (company_id, sha256)
);
CREATE TABLE IF NOT EXISTS passages (
  company_id   text NOT NULL,
  doc_id       text NOT NULL,
  line_from    integer NOT NULL CHECK (line_from >= 1),
  line_to      integer NOT NULL CHECK (line_to >= line_from),
  body         text NOT NULL,
  embedding    vector(1024) NOT NULL,
  PRIMARY KEY (company_id, doc_id, line_from),
  FOREIGN KEY (company_id, doc_id) REFERENCES documents (company_id, doc_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS passages_embedding ON passages USING hnsw (embedding vector_cosine_ops);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON documents;
CREATE POLICY tenant ON documents USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
ALTER TABLE passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE passages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON passages;
CREATE POLICY tenant ON passages USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, DELETE ON documents, passages TO ledger_app;

-- The expert's approved knowledge: written only by the publish job (as the owner role), read by the app.
CREATE TABLE IF NOT EXISTS knowledge_passages (
  ksor_doc     text NOT NULL,                       -- the KSoR document id
  ksor_version text NOT NULL,                       -- the version `ksor build` admitted
  line_from    integer NOT NULL,
  line_to      integer NOT NULL,
  body         text NOT NULL,
  embedding    vector(1024) NOT NULL,
  PRIMARY KEY (ksor_doc, ksor_version, line_from)
);
GRANT SELECT ON knowledge_passages TO ledger_app;
