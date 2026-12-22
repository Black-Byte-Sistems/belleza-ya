-- 0008_scoped_lookups_and_forced_rls.sql
-- Login by email and review links have no tenant yet, so each gets a read-only policy limited to
-- the exact email or token set for that transaction. RLS is forced so it also binds the table owner.
DROP POLICY IF EXISTS login_lookup_users ON users;
CREATE POLICY login_lookup_users ON users FOR SELECT
  USING (lower(email) = NULLIF(current_setting('app.login_email', true), ''));

DROP POLICY IF EXISTS review_lookup_appointments ON appointments;
CREATE POLICY review_lookup_appointments ON appointments FOR SELECT
  USING (review_token = NULLIF(current_setting('app.review_token', true), ''));

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = current_schema() AND c.relkind = 'r' AND c.relrowsecurity
  LOOP
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;