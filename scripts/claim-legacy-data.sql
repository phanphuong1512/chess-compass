-- One-time: give data that existed before migration 0001 to its real owner.
-- 1. Sign in once with the owner's Google account, then look up its id:
--      npx wrangler d1 execute chess-compass-db --remote --command "SELECT id, email FROM users"
-- 2. Replace OWNER_GOOGLE_ID below with that id and run:
--      npx wrangler d1 execute chess-compass-db --remote --file scripts/claim-legacy-data.sql
PRAGMA defer_foreign_keys = true;
UPDATE study_repertoires SET user_id = 'OWNER_GOOGLE_ID' WHERE user_id = '__legacy__';
UPDATE study_edges       SET user_id = 'OWNER_GOOGLE_ID' WHERE user_id = '__legacy__';
UPDATE study_cards       SET user_id = 'OWNER_GOOGLE_ID' WHERE user_id = '__legacy__';
UPDATE study_review_logs SET user_id = 'OWNER_GOOGLE_ID' WHERE user_id = '__legacy__';
UPDATE study_deviations  SET user_id = 'OWNER_GOOGLE_ID' WHERE user_id = '__legacy__';
