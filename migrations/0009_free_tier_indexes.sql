-- Covering indexes to eliminate full-repertoire scans on edge deletion and card cleanup,
-- keeping D1 row reads well within the Cloudflare Free Tier daily quota.
CREATE INDEX IF NOT EXISTS idx_study_edges_user_to_rep ON study_edges(user_id, to_node_id, repertoire_id);
CREATE INDEX IF NOT EXISTS idx_study_cards_user_node_rep ON study_cards(user_id, node_id, repertoire_id);
