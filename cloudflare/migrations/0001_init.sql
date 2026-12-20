-- Cloudflare D1 schema — application leads for 螢火蟲Girl
-- Apply with: npx wrangler d1 migrations apply fireflygirl-applications --remote

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  line_id TEXT NOT NULL,
  line_name TEXT NOT NULL DEFAULT '',
  role_type TEXT NOT NULL,
  identity TEXT NOT NULL DEFAULT '',
  experience TEXT NOT NULL DEFAULT '',
  days TEXT NOT NULL DEFAULT '',
  ig TEXT NOT NULL DEFAULT '',
  times TEXT NOT NULL,
  why TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'website',
  country TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_applications_created_at
  ON applications (created_at DESC);
