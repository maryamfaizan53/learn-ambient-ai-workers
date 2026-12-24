-- WhatsApp channel (step 20). A WhatsApp number (wa_id) is linked to exactly one member of one company,
-- by a one-time code the member makes while signed in. The company and role always come from this link,
-- never from what a message says.
CREATE TABLE IF NOT EXISTS whatsapp_links (
  wa_id       text PRIMARY KEY,               -- one number, one member
  company_id  text NOT NULL,
  user_id     text NOT NULL,
  linked_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (company_id, user_id)                -- one number per member
);
CREATE TABLE IF NOT EXISTS whatsapp_link_codes (
  code_hash   text PRIMARY KEY,               -- SHA-256 of the code; the code itself is never stored
  company_id  text NOT NULL,
  user_id     text NOT NULL,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);
ALTER TABLE whatsapp_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_links FORCE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_link_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_link_codes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON whatsapp_links;
CREATE POLICY tenant ON whatsapp_links USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
DROP POLICY IF EXISTS tenant ON whatsapp_link_codes;
CREATE POLICY tenant ON whatsapp_link_codes USING (company_id = current_setting('app.company_id', true)) WITH CHECK (company_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT, DELETE ON whatsapp_links TO ledger_app;
GRANT SELECT, INSERT, UPDATE (used_at) ON whatsapp_link_codes TO ledger_app;

-- The only two lookups that happen BEFORE we know the company: who is this number, and redeem a code.
-- They are narrow SECURITY DEFINER functions: each answers one question and cannot list anything.
CREATE OR REPLACE FUNCTION whatsapp_member(p_wa_id text) RETURNS TABLE (company_id text, user_id text)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT company_id, user_id FROM whatsapp_links WHERE wa_id = p_wa_id
$$;
CREATE OR REPLACE FUNCTION whatsapp_redeem_code(p_code_hash text, p_wa_id text) RETURNS TABLE (company_id text, user_id text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c whatsapp_link_codes%ROWTYPE;
BEGIN
  UPDATE whatsapp_link_codes SET used_at = clock_timestamp()
   WHERE code_hash = p_code_hash AND used_at IS NULL AND expires_at > clock_timestamp()
  RETURNING * INTO c;
  IF NOT FOUND THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM whatsapp_links WHERE wa_id = p_wa_id) THEN RETURN; END IF; -- a number links once
  DELETE FROM whatsapp_links WHERE whatsapp_links.company_id = c.company_id AND whatsapp_links.user_id = c.user_id; -- relinking moves the member's number
  INSERT INTO whatsapp_links (wa_id, company_id, user_id) VALUES (p_wa_id, c.company_id, c.user_id);
  RETURN QUERY SELECT c.company_id, c.user_id;
END $$;
REVOKE ALL ON FUNCTION whatsapp_member(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION whatsapp_redeem_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION whatsapp_member(text) TO ledger_app;
GRANT EXECUTE ON FUNCTION whatsapp_redeem_code(text, text) TO ledger_app;
