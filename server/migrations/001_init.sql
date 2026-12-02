-- SuaraKita! PostgreSQL Schema (Migration 001)
-- Based on approved stage2_technical_plan.md

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Kota Depok Regional Hierarchy
CREATE TABLE IF NOT EXISTS districts (
  district_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama VARCHAR(100) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS villages (
  village_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES districts(district_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  nama VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (district_id, nama)
);

-- 2. Users (Warga, Petugas, Admin)
CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  no_telepon VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('warga', 'petugas', 'admin')),
  admin_scope VARCHAR(20) CHECK (admin_scope IN ('kelurahan', 'kecamatan', 'kota')),
  district_id UUID REFERENCES districts(district_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  village_id UUID REFERENCES villages(village_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  jabatan VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notif_status_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notif_news_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notif_new_report_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notif_daily_summary BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Complaint Categories
CREATE TABLE IF NOT EXISTS complaint_categories (
  kategori_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama VARCHAR(100) NOT NULL UNIQUE,
  deskripsi TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Complaints (incident village_id is independent of reporter's residential users.village_id)
CREATE TABLE IF NOT EXISTS complaints (
  laporan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number VARCHAR(32) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  village_id UUID NOT NULL REFERENCES villages(village_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  kategori_id UUID NOT NULL REFERENCES complaint_categories(kategori_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  assigned_to UUID REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
  assigned_at TIMESTAMPTZ,
  judul VARCHAR(200) NOT NULL,
  deskripsi TEXT NOT NULL,
  lokasi VARCHAR(255),
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  status VARCHAR(30) NOT NULL DEFAULT 'Diajukan' CHECK (
    status IN (
      'Draft',
      'Diajukan',
      'Diverifikasi',
      'Diproses',
      'Selesai',
      'Ditolak',
      'Membutuhkan Informasi'
    )
  ),
  is_private BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Complaint Progress History
CREATE TABLE IF NOT EXISTS complaint_progress (
  progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  laporan_id UUID NOT NULL REFERENCES complaints(laporan_id) ON DELETE CASCADE ON UPDATE CASCADE,
  previous_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL CHECK (
    new_status IN (
      'Draft',
      'Diajukan',
      'Diverifikasi',
      'Diproses',
      'Selesai',
      'Ditolak',
      'Membutuhkan Informasi'
    )
  ),
  note TEXT,
  changed_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  is_public_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Live Chat (1-to-1 per complaint)
CREATE TABLE IF NOT EXISTS chat_conversations (
  conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  laporan_id UUID NOT NULL UNIQUE REFERENCES complaints(laporan_id) ON DELETE CASCADE ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  chat_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(conversation_id) ON DELETE CASCADE ON UPDATE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  isi TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Official Admin News & Announcements
CREATE TABLE IF NOT EXISTS news (
  news_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  kategori VARCHAR(60) NOT NULL,
  judul VARCHAR(200) NOT NULL,
  ringkasan TEXT,
  isi TEXT NOT NULL,
  cover_image VARCHAR(255),
  tags TEXT[] NOT NULL DEFAULT '{}',
  status VARCHAR(20) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Terbit', 'Diarsipkan')),
  view_count INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Citizen Feed & Moderation (Separate from Admin News)
CREATE TABLE IF NOT EXISTS citizen_posts (
  post_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  village_id UUID NOT NULL REFERENCES villages(village_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  judul VARCHAR(200) NOT NULL,
  isi TEXT NOT NULL,
  moderation_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderated_by UUID REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
  moderation_reason TEXT,
  moderated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Attachments (single-parent XOR constraint)
CREATE TABLE IF NOT EXISTS attachments (
  lampiran_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  laporan_id UUID REFERENCES complaints(laporan_id) ON DELETE CASCADE ON UPDATE CASCADE,
  news_id UUID REFERENCES news(news_id) ON DELETE CASCADE ON UPDATE CASCADE,
  post_id UUID REFERENCES citizen_posts(post_id) ON DELETE CASCADE ON UPDATE CASCADE,
  chat_id UUID REFERENCES chat_messages(chat_id) ON DELETE CASCADE ON UPDATE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_attachments_single_parent CHECK (
    num_nonnulls(laporan_id, news_id, post_id, chat_id) = 1
  )
);

-- 10. Emergency Contacts
CREATE TABLE IF NOT EXISTS emergency_contacts (
  kontak_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id UUID REFERENCES villages(village_id) ON DELETE SET NULL ON UPDATE CASCADE,
  nama VARCHAR(120) NOT NULL,
  nomor_telepon VARCHAR(40) NOT NULL,
  deskripsi VARCHAR(255),
  kategori VARCHAR(60) NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
  notif_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  tipe VARCHAR(50) NOT NULL,
  judul VARCHAR(160) NOT NULL,
  pesan TEXT NOT NULL,
  reference_id UUID,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Security & Operational Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id UUID,
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Important Indexes (stage2_technical_plan.md)
CREATE INDEX IF NOT EXISTS idx_complaints_village_status_created
  ON complaints(village_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_complaints_assigned_status
  ON complaints(assigned_to, status);

CREATE INDEX IF NOT EXISTS idx_complaints_user_created
  ON complaints(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_complaint_progress_laporan_created
  ON complaint_progress(laporan_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_created
  ON chat_messages(conversation_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_citizen_posts_village_mod_created
  ON citizen_posts(village_id, moderation_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created
  ON notifications(user_id, read_at, created_at DESC);
