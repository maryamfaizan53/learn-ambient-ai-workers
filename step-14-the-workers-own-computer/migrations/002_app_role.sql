-- Found on Neon dev (13 Dec 2026): the project owner role (ledger_desk_owner) has BYPASSRLS, so FORCE ROW
-- LEVEL SECURITY does NOT stop it. Shop B saw shop A's made-up row. Fix: every app transaction runs as
-- ledger_app, a role with no BYPASSRLS, via SET LOCAL ROLE. Verified after the fix: shop B sees 0 rows.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ledger_app') THEN
    CREATE ROLE ledger_app NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
GRANT ledger_app TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO ledger_app;
GRANT SELECT, INSERT ON customers, udhaar_movements TO ledger_app;
