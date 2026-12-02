-- Allow 'hidden' moderation_status on citizen_posts for Admin hide action
ALTER TABLE citizen_posts
  DROP CONSTRAINT IF EXISTS citizen_posts_moderation_status_check;

ALTER TABLE citizen_posts
  ADD CONSTRAINT citizen_posts_moderation_status_check
  CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'hidden'));
