-- Remove deprecated Citizen Feed table and its reference from attachments
-- Feed has been replaced by Informasi & Berita (news)

-- 1. Drop single-parent check constraint before removing post_id
ALTER TABLE attachments
  DROP CONSTRAINT IF EXISTS chk_attachments_single_parent;

-- 2. Remove any attachment rows that belonged to citizen_posts
DELETE FROM attachments
WHERE post_id IS NOT NULL;

-- 3. Drop post_id column (and its foreign key to citizen_posts) from attachments
ALTER TABLE attachments
  DROP COLUMN IF EXISTS post_id;

-- 4. Recreate single-parent check constraint for remaining parent columns
ALTER TABLE attachments
  ADD CONSTRAINT chk_attachments_single_parent CHECK (
    num_nonnulls(laporan_id, news_id, chat_id) = 1
  );

-- 5. Drop Citizen Feed index if it still exists
DROP INDEX IF EXISTS idx_citizen_posts_village_mod_created;

-- 6. Drop Citizen Feed table if it still exists
DROP TABLE IF EXISTS citizen_posts;
