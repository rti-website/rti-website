-- 021: lock out repeated failed admin sign-ins (security review, 17 Dec 2026).
--
-- One row per thing being counted: "u:<email or username>" for an account,
-- "ip:<address>" for a connection. src/lib/login-throttle.ts adds a failure,
-- and once an account has 5 (or an address 20) within 15 minutes, sign-in
-- for it answers "Too many attempts" for 15 minutes, right password or not.
-- A good sign-in clears the account's row; scripts/set-admin-password.mjs
-- clears it too.
--
-- Run once (dev and live share the database), before restarting the site:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/021_login_throttle.sql
-- Safe to run twice. Until it has run, the site counts in memory instead.

BEGIN;

CREATE TABLE IF NOT EXISTS login_throttle (
  key           text PRIMARY KEY,
  fails         integer     NOT NULL DEFAULT 0,
  first_fail_at timestamptz NOT NULL DEFAULT now(),
  locked_until  timestamptz
);

CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
INSERT INTO schema_migrations (name) VALUES ('021_login_throttle.sql') ON CONFLICT DO NOTHING;

COMMIT;
