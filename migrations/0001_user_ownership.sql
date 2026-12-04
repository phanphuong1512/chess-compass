-- 0001: per-user ownership of study data.
-- Rebuilds the study tables with a user_id column and per-user keys.
-- Existing rows are kept and assigned to owner '__legacy__' until claimed
-- (see openspec/changes/secure-study-data/design.md or docs/COLLABORATION.vi.md).

PRAGMA defer_foreign_keys = true;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, -- Google "sub"
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at INTEGER NOT NULL,
  last_login INTEGER NOT NULL
);

-- Move the old tables aside; the new ones take the final names.
ALTER TABLE study_repertoires RENAME TO _old_study_repertoires;
ALTER TABLE study_edges RENAME TO _old_study_edges;
ALTER TABLE study_cards RENAME TO _old_study_cards;
ALTER TABLE study_review_logs RENAME TO _old_study_review_logs;
ALTER TABLE study_deviations RENAME TO _old_study_deviations;

-- study_repertoires -----------------------------------------------------------
CREATE TABLE study_repertoires (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT NOT NULL CHECK(color IN ('white', 'black')),
  description TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
INSERT INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at)
  SELECT '__legacy__', id, name, color, description, created_at, updated_at FROM _old_study_repertoires;

-- study_edges -----------------------------------------------------------------
CREATE TABLE study_edges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  from_node_id TEXT NOT NULL,
  to_node_id TEXT NOT NULL,
  san TEXT NOT NULL,
  uci TEXT NOT NULL,
  repertoire_id TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  annotation TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id, repertoire_id) REFERENCES study_repertoires(user_id, id) ON DELETE CASCADE,
  UNIQUE (user_id, from_node_id, to_node_id, san, repertoire_id)
);
INSERT INTO study_edges (id, user_id, from_node_id, to_node_id, san, uci, repertoire_id, sort_order, annotation, created_at)
  SELECT e.id, '__legacy__', e.from_node_id, e.to_node_id, e.san, e.uci, e.repertoire_id, e.sort_order, e.annotation, e.created_at
  FROM _old_study_edges e WHERE e.repertoire_id IN (SELECT id FROM _old_study_repertoires);

-- study_cards -----------------------------------------------------------------
CREATE TABLE study_cards (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  repertoire_id TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'new',
  stability REAL NOT NULL DEFAULT 0.0,
  difficulty REAL NOT NULL DEFAULT 0.0,
  elapsed_days REAL NOT NULL DEFAULT 0.0,
  scheduled_days REAL NOT NULL DEFAULT 0.0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_review INTEGER NOT NULL DEFAULT 0,
  due_date INTEGER NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (node_id) REFERENCES study_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, repertoire_id) REFERENCES study_repertoires(user_id, id) ON DELETE CASCADE
);
INSERT INTO study_cards (user_id, id, node_id, repertoire_id, state, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, last_review, due_date)
  SELECT '__legacy__', c.id, c.node_id, c.repertoire_id, c.state, c.stability, c.difficulty, c.elapsed_days, c.scheduled_days, c.reps, c.lapses, c.last_review, c.due_date
  FROM _old_study_cards c WHERE c.repertoire_id IN (SELECT id FROM _old_study_repertoires);

-- study_review_logs -----------------------------------------------------------
CREATE TABLE study_review_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  state TEXT NOT NULL,
  stability REAL NOT NULL,
  difficulty REAL NOT NULL,
  reviewed_at INTEGER NOT NULL,
  FOREIGN KEY (user_id, card_id) REFERENCES study_cards(user_id, id) ON DELETE CASCADE
);
INSERT INTO study_review_logs (id, user_id, card_id, rating, state, stability, difficulty, reviewed_at)
  SELECT l.id, '__legacy__', l.card_id, l.rating, l.state, l.stability, l.difficulty, l.reviewed_at
  FROM _old_study_review_logs l WHERE l.card_id IN (SELECT c.id FROM _old_study_cards c WHERE c.repertoire_id IN (SELECT id FROM _old_study_repertoires));

-- study_deviations ------------------------------------------------------------
CREATE TABLE study_deviations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK(platform IN ('lichess', 'chesscom')),
  player_username TEXT NOT NULL,
  player_color TEXT NOT NULL CHECK(player_color IN ('white', 'black')),
  deviation_ply INTEGER NOT NULL,
  played_move TEXT NOT NULL,
  prepared_move TEXT,
  position_fen TEXT NOT NULL,
  centipawn_loss REAL,
  is_opponent_deviation INTEGER NOT NULL DEFAULT 0,
  repertoire_id TEXT NOT NULL,
  added_to_training INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id, repertoire_id) REFERENCES study_repertoires(user_id, id) ON DELETE CASCADE
);
INSERT INTO study_deviations (id, user_id, game_id, platform, player_username, player_color, deviation_ply, played_move, prepared_move, position_fen, centipawn_loss, is_opponent_deviation, repertoire_id, added_to_training, created_at)
  SELECT d.id, '__legacy__', d.game_id, d.platform, d.player_username, d.player_color, d.deviation_ply, d.played_move, d.prepared_move, d.position_fen, d.centipawn_loss, d.is_opponent_deviation, d.repertoire_id, d.added_to_training, d.created_at
  FROM _old_study_deviations d WHERE d.repertoire_id IN (SELECT id FROM _old_study_repertoires);

-- drop the old tables (children first) ------------------------------------
DROP TABLE _old_study_review_logs;
DROP TABLE _old_study_deviations;
DROP TABLE _old_study_cards;
DROP TABLE _old_study_edges;
DROP TABLE _old_study_repertoires;

CREATE INDEX IF NOT EXISTS idx_study_edges_user_from_rep ON study_edges(user_id, from_node_id, repertoire_id);
CREATE INDEX IF NOT EXISTS idx_study_edges_user_rep ON study_edges(user_id, repertoire_id);
CREATE INDEX IF NOT EXISTS idx_study_cards_user_due ON study_cards(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_study_cards_user_rep ON study_cards(user_id, repertoire_id);
CREATE INDEX IF NOT EXISTS idx_study_review_logs_user_card ON study_review_logs(user_id, card_id);
CREATE INDEX IF NOT EXISTS idx_study_deviations_user_rep ON study_deviations(user_id, repertoire_id);
