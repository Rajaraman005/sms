// ============================================================
// Auth Service — Enterprise JWT + bcrypt + OTP Verification
// ============================================================
import { authRepository } from '../repositories/auth.repository';
import { emailService, generateOTP } from './email.service';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User, AuthResponse, SignupRequest } from '../../shared/types';
import logger from '../utils/logger';

// ── JWT Secret: generate a strong random one if not set in .env ──
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
if (!process.env.JWT_SECRET) {
  logger.warn('[Auth] JWT_SECRET not set in .env — using auto-generated secret (tokens will invalidate on restart)');
}

const TOKEN_EXPIRY = '24h';
const OTP_EXPIRY_MINUTES = 10;

// Dummy hash for timing-attack prevention (valid bcrypt format)
const DUMMY_HASH = '$2a$12$LJ3m4ys3Lk0TSwHiPjGxf.BkBmXBIg/c3F3S2jKV5wI5Hq9NO92sy';

export class AuthService {
  // ── Login ──
  async login(username: string, password: string): Promise<AuthResponse> {
    const user = await authRepository.findByUsername(username);

    // Anti-enumeration: same error message + timing for both cases
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      throw new Error('Invalid username or password');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid username or password');
    }

    if (!user.email_verified) {
      throw new Error('EMAIL_NOT_VERIFIED');
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
        email_verified: user.email_verified,
        role: user.role,
        created_at: user.created_at,
      },
    };
  }

  // ── Signup ──
  async signup(data: SignupRequest): Promise<{ message: string; email: string }> {
    if (data.password !== data.confirm_password) {
      throw new Error('Passwords do not match');
    }

    if (data.password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    const existingUser = await authRepository.findByUsername(data.username);
    if (existingUser) {
      throw new Error(`Username "${data.username}" is already taken`);
    }

    if (data.email) {
      const existingEmail = await authRepository.findByEmail(data.email);
      if (existingEmail) {
        throw new Error(`Email "${data.email}" is already registered`);
      }
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await authRepository.create(
      data.username,
      passwordHash,
      data.name,
      data.email,
      data.phone_number
    );

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();
    await authRepository.updateVerificationOTP(user.id, otp, expiresAt);

    const emailResult = await emailService.sendVerificationOTP(
      data.email,
      data.name || data.username,
      otp
    );

    if (!emailResult.success) {
      logger.warn(`[Auth] OTP email failed for ${data.email}: ${emailResult.error}`);
    }

    logger.info(`[Auth] User "${data.username}" created. OTP sent to ${data.email}`);

    return {
      message: 'Account created. Please check your email for the verification code.',
      email: data.email,
    };
  }

  // ── Verify OTP ──
  async verifyOTP(email: string, otp: string): Promise<AuthResponse> {
    const user = await authRepository.findByEmail(email);

    if (!user) {
      throw new Error('No account found with this email');
    }

    if (user.email_verified) {
      throw new Error('Email is already verified');
    }

    if (!user.email_otp || user.email_otp !== otp) {
      throw new Error('Invalid verification code');
    }

    if (!user.email_otp_expires_at || new Date(user.email_otp_expires_at) < new Date()) {
      throw new Error('Verification code has expired. Please request a new one.');
    }

    await authRepository.updateEmailVerified(user.id, true);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    logger.info(`[Auth] Email verified for user "${user.username}" via OTP`);

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
        email_verified: true,
        role: user.role,
        created_at: user.created_at,
      },
    };
  }

  // ── Resend OTP ──
  async resendOTP(email: string): Promise<{ message: string }> {
    const user = await authRepository.findByEmail(email);
    if (!user) {
      throw new Error('No account found with this email');
    }

    if (user.email_verified) {
      throw new Error('Email is already verified');
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();
    await authRepository.updateVerificationOTP(user.id, otp, expiresAt);

    const emailResult = await emailService.sendVerificationOTP(
      email,
      user.name || user.username,
      otp
    );

    if (!emailResult.success) {
      throw new Error(`Failed to send verification code: ${emailResult.error}`);
    }

    logger.info(`[Auth] OTP re-sent to ${email}`);
    return { message: 'New verification code sent. Please check your inbox.' };
  }

  // ── Check Verification Status ──
  async checkVerificationStatus(email: string): Promise<{ verified: boolean }> {
    const user = await authRepository.findByEmail(email);
    if (!user) {
      throw new Error('No account found with this email');
    }
    return { verified: !!user.email_verified };
  }

  // ── Verify JWT Token ──
  verifyToken(token: string): { id: number; username: string; role: string } {
    return jwt.verify(token, JWT_SECRET) as any;
  }
}

export const authService = new AuthService();
