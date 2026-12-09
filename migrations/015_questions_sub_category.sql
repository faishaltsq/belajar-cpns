-- Subtopic per question, so packages served from the database keep the label
-- their bundled JSON carries (the diagnostic and the drill group by it).
-- Filled by scripts/backfill-sub-category.mjs; NULL means "Umum".
ALTER TABLE questions ADD COLUMN IF NOT EXISTS sub_category VARCHAR(100);
