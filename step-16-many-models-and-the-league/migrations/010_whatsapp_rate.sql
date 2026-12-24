-- Step 24 finding F6, the founder's "fix" (13 Dec 2026): a daily cap per WhatsApp number, so flooding
-- can't use up the free model budget. Counted BEFORE we know the company, so it is a pre-tenant table
-- reached only through one narrow function (like migrations/008).
CREATE TABLE IF NOT EXISTS whatsapp_rate (
  wa_id  text NOT NULL,
  day    date NOT NULL,
  kind   text NOT NULL CHECK (kind IN ('message', 'invite')),
  n      integer NOT NULL DEFAULT 0,
  PRIMARY KEY (wa_id, day, kind)
);
ALTER TABLE whatsapp_rate ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_rate FORCE ROW LEVEL SECURITY; -- no policy: ledger_app can't read or write it directly
CREATE OR REPLACE FUNCTION whatsapp_hit(p_wa_id text, p_day date, p_kind text, p_limit integer) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO whatsapp_rate (wa_id, day, kind, n) VALUES (p_wa_id, p_day, p_kind, 1)
  ON CONFLICT (wa_id, day, kind) DO UPDATE SET n = whatsapp_rate.n + 1
  RETURNING n <= p_limit
$$;
REVOKE ALL ON FUNCTION whatsapp_hit(text, date, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION whatsapp_hit(text, date, text, integer) TO ledger_app;
