-- Undoes db/021_login_throttle.sql (npm run db:down -- 021_login_throttle).
BEGIN;
DROP TABLE IF EXISTS login_throttle;
DELETE FROM schema_migrations WHERE name = '021_login_throttle.sql';
COMMIT;
