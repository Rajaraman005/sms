// ============================================================
// Email Service — Resend (Enterprise-Grade OTP Email Delivery)
// ============================================================
import { Resend } from 'resend';
import logger from '../utils/logger';

// ── Configuration ──
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
const APP_NAME = 'SMS Desktop';

// ── Resend Client ──
const resend = new Resend(RESEND_API_KEY);

// ── OTP Generator ──
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ── Email Templates ──

/**
 * Generates a premium HTML email with a 6-digit OTP code.
 */
function buildOTPEmailHTML(userName: string, otp: string): string {
  const digits = otp.split('');
  const digitBoxes = digits
    .map(
      (d) =>
        `<td style="width:52px;height:60px;background:#f0f2f5;border-radius:12px;text-align:center;font-size:28px;font-weight:800;color:#1a2433;font-family:'Segoe UI',Roboto,monospace;letter-spacing:2px;border:2px solid #e0e3e8;">${d}</td>`
    )
    .join('<td style="width:8px;"></td>');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#1a2433;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#1a2433;padding:40px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.3);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#354b66 0%,#1a2433 100%);padding:48px 40px;text-align:center;">
              <div style="font-size:36px;margin-bottom:16px;">🔐</div>
              <h1 style="color:#ffffff;font-size:26px;font-weight:700;margin:0;letter-spacing:-0.5px;">
                Verification Code
              </h1>
              <p style="color:rgba(255,255,255,0.7);font-size:14px;margin:12px 0 0;">
                Use this code to verify your account
              </p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 32px;">
              <p style="color:#333;font-size:16px;line-height:1.6;margin:0 0 8px;">
                Hi <strong>${userName}</strong>,
              </p>
              <p style="color:#555;font-size:15px;line-height:1.6;margin:0 0 32px;">
                Enter the following 6-digit code in the ${APP_NAME} app to verify your email address:
              </p>
              <!-- OTP Boxes -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                <tr>${digitBoxes}</tr>
              </table>
              <p style="color:#999;font-size:13px;line-height:1.6;text-align:center;margin:0 0 24px;">
                This code expires in <strong>10 minutes</strong>. Do not share it with anyone.
              </p>
              <!-- Security Notice -->
              <div style="padding:16px;background:#fff8e1;border-radius:12px;border:1px solid #ffe082;">
                <p style="color:#f57c00;font-size:12px;margin:0;text-align:center;">
                  ⚠️ If you didn't request this code, please ignore this email.
                </p>
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;background:#f8f9fa;text-align:center;border-top:1px solid #eee;">
              <p style="color:#aaa;font-size:12px;margin:0;">
                &copy; ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Email Service Class ──

export class EmailService {
  /**
   * Sends a 6-digit OTP verification email.
   */
  async sendVerificationOTP(
    to: string,
    userName: string,
    otp: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!RESEND_API_KEY) {
      logger.error('[Email] RESEND_API_KEY is not configured in .env');
      return { success: false, error: 'Email service not configured' };
    }

    try {
      const { data, error } = await resend.emails.send({
        from: `${APP_NAME} <${RESEND_FROM_EMAIL}>`,
        to: [to],
        subject: `${otp} is your ${APP_NAME} verification code`,
        html: buildOTPEmailHTML(userName, otp),
      });

      if (error) {
        logger.error(`[Email] Resend API error: ${JSON.stringify(error)}`);
        return { success: false, error: error.message };
      }

      logger.info(`[Email] OTP email sent to ${to} (ID: ${data?.id})`);
      return { success: true, messageId: data?.id };
    } catch (err: any) {
      logger.error(`[Email] Failed to send OTP email: ${err.message}`);
      return { success: false, error: err.message };
    }
  }
}

export const emailService = new EmailService();
