// ============================================================
// Auth Controller — Supabase (async, OTP email verification)
// ============================================================
import { Router, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import logger from '../utils/logger';

const router = Router();

// ── Login ──
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const result = await authService.login(username, password);
    res.json({ success: true, data: result });
  } catch (error: any) {
    // Special handling for unverified email
    if (error.message === 'EMAIL_NOT_VERIFIED') {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email before logging in.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }
    logger.warn(error.message);
    res.status(401).json({ success: false, error: error.message });
  }
});

// ── Signup ──
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const result = await authService.signup(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.warn(`Signup failed: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── Verify OTP ──
router.post('/verify-otp', async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, error: 'Email and OTP are required' });
    }
    const result = await authService.verifyOTP(email, otp);
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.warn(`OTP verification failed: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── Resend OTP ──
router.post('/resend-otp', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    const result = await authService.resendOTP(email);
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.warn(`Resend OTP failed: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── Check Verification Status ──
router.post('/check-verification', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    const result = await authService.checkVerificationStatus(email);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── Logout ──
router.post('/logout', (_req: Request, res: Response) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
