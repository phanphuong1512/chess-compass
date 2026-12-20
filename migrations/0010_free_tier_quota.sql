-- 0010: keep D1 inside the Free plan quotas (change harden-free-tier-limits).
-- Additive except for dropping three indexes; no table rebuild.

-- 1. Daily XP per user, so the leaderboard stops scanning every review log.
--    counted = reviews that earn XP that day: at most 3 per card per UTC day, the same cap as
--    lib/progress/xp.ts MAX_COUNTED_PER_CARD_DAY. Kept by the trigger below; XP already earned
--    stays when the lines it came from are deleted.
CREATE TABLE IF NOT EXISTS study_xp_days (
  user_id TEXT NOT NULL,
  day INTEGER NOT NULL, -- floor(reviewed_at / 86400000), UTC
  counted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
) WITHOUT ROWID;

INSERT OR IGNORE INTO study_xp_days (user_id, day, counted)
  SELECT user_id, day, SUM(MIN(n, 3)) FROM (
    SELECT user_id, card_id, reviewed_at / 86400000 AS day, COUNT(*) AS n
    FROM study_review_logs
    WHERE reviewed_at >= 0
    GROUP BY user_id, card_id, day
  ) GROUP BY user_id, day;

CREATE TRIGGER IF NOT EXISTS study_xp_days_after_log
AFTER INSERT ON study_review_logs
WHEN NEW.reviewed_at >= 0
BEGIN
  INSERT INTO study_xp_days (user_id, day, counted)
  VALUES (
    NEW.user_id,
    NEW.reviewed_at / 86400000,
    CASE WHEN (
      SELECT COUNT(*) FROM study_review_logs
      WHERE user_id = NEW.user_id AND card_id = NEW.card_id
        AND reviewed_at >= (NEW.reviewed_at / 86400000) * 86400000
        AND reviewed_at < (NEW.reviewed_at / 86400000 + 1) * 86400000
    ) <= 3 THEN 1 ELSE 0 END
  )
  ON CONFLICT (user_id, day) DO UPDATE SET counted = counted + excluded.counted;
END;

-- 2. Bumped on every write to the user's moves or cards. The app keeps the graph it last
--    downloaded and skips the next download while this number has not changed.
ALTER TABLE users ADD COLUMN study_rev INTEGER NOT NULL DEFAULT 0;

-- 3. Every index is one more row written per inserted or updated row, and the Free plan allows
--    100,000 rows written a day. These four serve no frequent query:
--    - (user_id, from_node_id, repertoire_id) duplicates the prefix of the edges' UNIQUE index;
--    - (user_id, to_node_id, repertoire_id) and (user_id, node_id, repertoire_id) only speed up
--      the rare card clean-up after a move is deleted (0009), which (user_id, repertoire_id) covers;
--    - (user_id, due_date) on cards: due order is sorted in memory, and every review rewrote it.
DROP INDEX IF EXISTS idx_study_edges_user_from_rep;
DROP INDEX IF EXISTS idx_study_edges_user_to_rep;
DROP INDEX IF EXISTS idx_study_cards_user_node_rep;
DROP INDEX IF EXISTS idx_study_cards_user_due;
