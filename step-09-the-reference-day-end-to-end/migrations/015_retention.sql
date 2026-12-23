-- Retention (step 33, the founder's periods, 16 Dec 2026). One function deletes what has expired for the
-- company set in the transaction, and only that company (it filters by the setting itself, so it is safe
-- even where row-level security doesn't bind the function's owner). The periods are fixed here, not passed
-- in, so the app can never ask it to delete more. It returns how many rows it deleted from each table.
--   owner_messages: 30 days after they were sent (never before they are sent)
--   audit_log:      1 year
--   feedback_items: 1 year
-- Not here: the books (kept while the shop is a customer; after it leaves, step 30's deletion, her "40a"),
-- door_decisions and case_records (kept with the books until the founder decides otherwise), and the AI
-- conversations (Durable Objects, 90 days idle, deleted by the conversation itself).
CREATE OR REPLACE FUNCTION retention_purge(p_now timestamptz) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c text := current_setting('app.company_id', true);
  n_msg int; n_audit int; n_fb int;
BEGIN
  IF c IS NULL OR c = '' THEN RAISE EXCEPTION 'retention_purge needs a company'; END IF;
  DELETE FROM owner_messages WHERE company_id = c AND sent_at IS NOT NULL AND sent_at < p_now - interval '30 days';
  GET DIAGNOSTICS n_msg = ROW_COUNT;
  DELETE FROM audit_log WHERE company_id = c AND at < p_now - interval '1 year';
  GET DIAGNOSTICS n_audit = ROW_COUNT;
  DELETE FROM feedback_items WHERE company_id = c AND created_at < p_now - interval '1 year';
  GET DIAGNOSTICS n_fb = ROW_COUNT;
  RETURN jsonb_build_object('owner_messages', n_msg, 'audit_log', n_audit, 'feedback_items', n_fb);
END $$;
REVOKE ALL ON FUNCTION retention_purge(timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION retention_purge(timestamptz) TO ledger_app;
