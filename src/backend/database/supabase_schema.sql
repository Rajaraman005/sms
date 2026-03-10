-- ============================================================
-- Enterprise SMS Desktop Application — Supabase PostgreSQL Schema
-- Run this in the Supabase SQL Editor (supabase.com → SQL Editor)
-- ============================================================
-- Architecture: Single Supabase, multi-tenant via user_id
-- All data is scoped per user. Service role key used by backend.
-- ============================================================

-- ═══════════════════════════════════════════════════════════════
-- TABLES
-- ═══════════════════════════════════════════════════════════════

-- Users (authentication)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  email TEXT UNIQUE,
  phone_number TEXT,
  email_verified BOOLEAN DEFAULT FALSE,
  email_otp TEXT,
  email_otp_expires_at TIMESTAMPTZ,
  role TEXT DEFAULT 'user',
  daily_sms_limit INTEGER DEFAULT 500,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SMS Templates (Handlebars-powered, scoped per user)
CREATE TABLE IF NOT EXISTS templates (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contacts (uploaded from Excel, scoped per user)
CREATE TABLE IF NOT EXISTS contacts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  vehicle_number TEXT,
  start_date TEXT,
  end_date TEXT,
  status TEXT DEFAULT 'pending',
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- SMS Queue (persistent, crash-safe, scoped per user)
CREATE TABLE IF NOT EXISTS sms_queue (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(contact_id, template_id)
);

-- SMS Logs (delivery tracking + cost, scoped per user)
CREATE TABLE IF NOT EXISTS sms_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
  template_id INTEGER REFERENCES templates(id) ON DELETE SET NULL,
  phone_number TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  provider_response TEXT,
  retry_count INTEGER DEFAULT 0,
  sms_cost NUMERIC(10,4) DEFAULT 0,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Settings (key-value store, global — admin only)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Audit Logs (enterprise compliance)
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_contacts_user ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_batch ON contacts(batch_id);
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_contacts_end_date ON contacts(end_date);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);

CREATE INDEX IF NOT EXISTS idx_templates_user ON templates(user_id);

CREATE INDEX IF NOT EXISTS idx_sms_queue_user ON sms_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_sms_queue_status ON sms_queue(status);
CREATE INDEX IF NOT EXISTS idx_sms_queue_scheduled ON sms_queue(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_sms_queue_created ON sms_queue(created_at);

CREATE INDEX IF NOT EXISTS idx_sms_logs_user ON sms_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sms_logs_status ON sms_logs(status);
CREATE INDEX IF NOT EXISTS idx_sms_logs_sent_at ON sms_logs(sent_at);
CREATE INDEX IF NOT EXISTS idx_sms_logs_created ON sms_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_sms_logs_phone ON sms_logs(phone_number);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

CREATE INDEX IF NOT EXISTS idx_users_email_otp ON users (email, email_otp) WHERE email_otp IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users (email_verified) WHERE email_verified = FALSE;

-- ═══════════════════════════════════════════════════════════════
-- RPC FUNCTIONS
-- ═══════════════════════════════════════════════════════════════

-- Dashboard statistics (scoped per user)
CREATE OR REPLACE FUNCTION dashboard_stats(p_user_id INTEGER)
RETURNS JSON
LANGUAGE SQL
STABLE
AS $$
  SELECT json_build_object(
    'total_contacts', (SELECT COUNT(*) FROM contacts WHERE user_id = p_user_id),
    'sms_sent_today', (SELECT COUNT(*) FROM sms_logs WHERE user_id = p_user_id AND status = 'sent' AND sent_at::date = CURRENT_DATE),
    'sms_failed', (SELECT COUNT(*) FROM sms_logs WHERE user_id = p_user_id AND status = 'failed'),
    'sms_pending', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status IN ('queued', 'sending')),
    'templates_count', (SELECT COUNT(*) FROM templates WHERE user_id = p_user_id),
    'total_cost_today', (SELECT COALESCE(SUM(sms_cost), 0) FROM sms_logs WHERE user_id = p_user_id AND sent_at::date = CURRENT_DATE)
  );
$$;

-- Daily SMS statistics for charts (scoped per user)
CREATE OR REPLACE FUNCTION daily_sms_stats(p_user_id INTEGER, days_back INTEGER DEFAULT 7)
RETURNS TABLE(date DATE, sent BIGINT, failed BIGINT)
LANGUAGE SQL
STABLE
AS $$
  SELECT
    sent_at::date AS date,
    COUNT(*) FILTER (WHERE status = 'sent') AS sent,
    COUNT(*) FILTER (WHERE status = 'failed') AS failed
  FROM sms_logs
  WHERE user_id = p_user_id AND created_at >= CURRENT_DATE - days_back
  GROUP BY sent_at::date
  ORDER BY date;
$$;

-- Queue status summary (scoped per user)
CREATE OR REPLACE FUNCTION queue_status(p_user_id INTEGER)
RETURNS JSON
LANGUAGE SQL
STABLE
AS $$
  SELECT json_build_object(
    'total', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id),
    'queued', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status = 'queued'),
    'sending', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status = 'sending'),
    'sent', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status = 'sent'),
    'failed', (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status = 'failed'),
    'progress', CASE
      WHEN (SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id) = 0 THEN 0
      ELSE ROUND(((SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id AND status IN ('sent','failed'))::numeric / GREATEST((SELECT COUNT(*) FROM sms_queue WHERE user_id = p_user_id), 1)) * 100)
    END
  );
$$;

-- Get user's daily SMS count (for limit enforcement)
CREATE OR REPLACE FUNCTION user_sms_sent_today(p_user_id INTEGER)
RETURNS INTEGER
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(COUNT(*)::INTEGER, 0)
  FROM sms_logs
  WHERE user_id = p_user_id AND status = 'sent' AND sent_at::date = CURRENT_DATE;
$$;

-- OTP Verification (atomic, race-condition safe)
CREATE OR REPLACE FUNCTION verify_user_otp(p_email TEXT, p_otp TEXT)
RETURNS TABLE (
  user_id INTEGER,
  username TEXT,
  email TEXT,
  role TEXT,
  verified BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user RECORD;
BEGIN
  SELECT u.id, u.username, u.email, u.role, u.email_verified
  INTO v_user
  FROM users u
  WHERE u.email = p_email
    AND u.email_otp = p_otp
    AND u.email_otp_expires_at > NOW()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired verification code';
  END IF;

  IF v_user.email_verified THEN
    RAISE EXCEPTION 'Email is already verified';
  END IF;

  UPDATE users
  SET email_verified = TRUE,
      email_otp = NULL,
      email_otp_expires_at = NULL
  WHERE id = v_user.id;

  RETURN QUERY
  SELECT v_user.id, v_user.username, v_user.email, v_user.role, TRUE;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════════
-- Service role key (used by backend) bypasses ALL RLS automatically.
-- Anon key gets read-only on logs/queue for Realtime dashboard only.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Anon key policies (read-only, for Realtime subscriptions)
CREATE POLICY "anon_read_queue" ON sms_queue FOR SELECT USING (true);
CREATE POLICY "anon_read_logs" ON sms_logs FOR SELECT USING (true);
CREATE POLICY "anon_read_templates" ON templates FOR SELECT USING (true);
CREATE POLICY "anon_read_settings" ON settings FOR SELECT USING (
  key NOT LIKE '%api_key%' AND key NOT LIKE '%secret%'
);

-- ═══════════════════════════════════════════════════════════════
-- REALTIME
-- ═══════════════════════════════════════════════════════════════

ALTER PUBLICATION supabase_realtime ADD TABLE sms_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE sms_queue;

-- ═══════════════════════════════════════════════════════════════
-- DEFAULT DATA (no secrets, no hardcoded passwords)
-- ═══════════════════════════════════════════════════════════════

INSERT INTO settings (key, value) VALUES ('fast2sms_route', 'q') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('fast2sms_sender_id', '') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('fast2sms_template_id', '') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('rate_limit', '10') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('retry_count', '3') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('retry_delay_ms', '5000') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('daily_sms_limit', '500') ON CONFLICT (key) DO NOTHING;
