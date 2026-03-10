-- ============================================================
-- Email OTP Verification Migration — Supabase PostgreSQL
-- Run this in the Supabase SQL Editor AFTER the main schema.
-- ============================================================

-- ═══════════════════════════════════════════════════════════════
-- 1. ADD VERIFICATION COLUMNS TO USERS TABLE
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_otp TEXT,
  ADD COLUMN IF NOT EXISTS email_otp_expires_at TIMESTAMPTZ;

-- ═══════════════════════════════════════════════════════════════
-- 2. INDEX FOR FAST OTP LOOKUPS
-- ═══════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_users_email_otp
  ON users (email, email_otp)
  WHERE email_otp IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_email_verified
  ON users (email_verified)
  WHERE email_verified = FALSE;

-- ═══════════════════════════════════════════════════════════════
-- 3. RPC: VERIFY OTP (atomic, race-condition safe)
-- ═══════════════════════════════════════════════════════════════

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
  -- Find user with matching, non-expired OTP
  SELECT u.id, u.username, u.email, u.role, u.email_verified
  INTO v_user
  FROM users u
  WHERE u.email = p_email
    AND u.email_otp = p_otp
    AND u.email_otp_expires_at > NOW()
  FOR UPDATE;  -- Lock row to prevent race conditions

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired verification code';
  END IF;

  IF v_user.email_verified THEN
    RAISE EXCEPTION 'Email is already verified';
  END IF;

  -- Mark as verified and clear OTP
  UPDATE users
  SET email_verified = TRUE,
      email_otp = NULL,
      email_otp_expires_at = NULL
  WHERE id = v_user.id;

  -- Return verified user info
  RETURN QUERY
  SELECT v_user.id, v_user.username, v_user.email, v_user.role, TRUE;
END;
$$;
