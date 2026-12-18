-- 022: admin security (18 Dec 2026).
--
-- Everything the admin security brief needs in the database, in one file:
--   * roles: Team lead added; the SEO role is folded into Editor
--     (Sales agent and Ads manager stay, as Asim chose);
--   * the sign-in lock ladder on each account (3 wrong = 30 minutes, 3 more =
--     2 hours, 3 more = locked until an administrator unlocks it);
--   * temporary passwords (must_change_password);
--   * 2-step sign-in with an authenticator app (secret stored encrypted,
--     backup codes stored only as hashes);
--   * sessions: last use (12-hour idle sign-out), 2-step half-way state, IP;
--   * known browsers, for "signed in from a new browser";
--   * posts.review_requested_at, for a writer's "Submit for review";
--   * the activity log.
--
-- Run with:  npm run db:migrate
-- Safe to run twice: every statement checks before it changes anything.

BEGIN;

-- ------------------------------------------------------------------ roles --
-- The constraint is replaced first so the UPDATE below is allowed to write
-- 'editor' over 'seo' whatever the old constraint said.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
UPDATE users SET role = 'editor' WHERE role = 'seo';
UPDATE users SET role = 'author'
 WHERE role NOT IN ('administrator', 'team_lead', 'editor', 'author', 'agent', 'ads');
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('administrator', 'team_lead', 'editor', 'author', 'agent', 'ads'));

-- ------------------------------------------------ passwords and the ladder --
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password boolean     NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at  timestamptz;
-- 0 = not locked yet; 1 = has been locked 30 min; 2 = has been locked 2 h;
-- 3 = locked until an administrator unlocks it.
ALTER TABLE users ADD COLUMN IF NOT EXISTS lock_stage           smallint    NOT NULL DEFAULT 0;
-- Wrong passwords or codes since the last lock (or the last good sign-in).
ALTER TABLE users ADD COLUMN IF NOT EXISTS lock_fails           smallint    NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until         timestamptz;

-- ------------------------------------------------------------- 2-step ------
-- AES-256-GCM, key derived from ADMIN_SESSION_SECRET (src/lib/totp.ts).
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret          text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_pending         text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled         boolean     NOT NULL DEFAULT false;
-- The last 30-second step a code was accepted for: the same code twice fails.
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_last_step       bigint      NOT NULL DEFAULT 0;
-- HMAC-SHA256 of each unused backup code. Never the codes themselves.
ALTER TABLE users ADD COLUMN IF NOT EXISTS backup_codes         text[]      NOT NULL DEFAULT '{}';

-- ---------------------------------------------------------------- sessions --
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now();
-- 'full' = signed in; 'mfa' = password accepted, waiting for the 2-step code.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS stage        text        NOT NULL DEFAULT 'full';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS ip           text;

-- ----------------------------------------------------------- new browsers --
CREATE TABLE IF NOT EXISTS admin_browsers (
  user_id     bigint      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  browser     text        NOT NULL,          -- sha256 of a random cookie value
  first_seen  timestamptz NOT NULL DEFAULT now(),
  last_seen   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, browser)
);

-- ------------------------------------------------------ submit for review --
ALTER TABLE posts ADD COLUMN IF NOT EXISTS review_requested_at timestamptz;

-- ------------------------------------------------------------ activity log --
-- kind 'security': sign-ins, locks, passwords, 2-step, people, settings.
-- kind 'change'  : every other change made in the admin.
-- details holds field NAMES and ids only: never passwords, codes or what
-- somebody typed into a form.
CREATE TABLE IF NOT EXISTS activity_log (
  id         bigserial   PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  kind       text        NOT NULL CHECK (kind IN ('security', 'change')),
  action     text        NOT NULL,
  user_id    bigint      REFERENCES users(id) ON DELETE SET NULL,
  user_name  text,
  target     text,
  details    jsonb,
  ip         text,
  browser    text
);
CREATE INDEX IF NOT EXISTS activity_log_at_idx   ON activity_log (at DESC);
CREATE INDEX IF NOT EXISTS activity_log_kind_idx ON activity_log (kind, at DESC);
CREATE INDEX IF NOT EXISTS activity_log_user_idx ON activity_log (user_id, at DESC);

-- The per-IP counter stays in login_throttle (db/021); the old per-account
-- rows ("u:...") are replaced by the ladder above.
CREATE TABLE IF NOT EXISTS login_throttle (
  key           text PRIMARY KEY,
  fails         integer     NOT NULL DEFAULT 0,
  first_fail_at timestamptz NOT NULL DEFAULT now(),
  locked_until  timestamptz
);
DELETE FROM login_throttle WHERE key LIKE 'u:%';

CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
INSERT INTO schema_migrations (name) VALUES ('022_admin_security.sql') ON CONFLICT DO NOTHING;

COMMIT;
