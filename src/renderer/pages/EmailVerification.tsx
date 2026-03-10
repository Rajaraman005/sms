// ============================================================
// Email Verification Page — OTP Input (Premium Split-Screen UI)
// ============================================================
import React, { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';
import bgImage from '../../signup img.jpg';
import './Auth.css';

interface EmailVerificationProps {
  email: string;
  onVerified: (token: string, user: any) => void;
  onNavigateLogin: () => void;
}

const OTP_LENGTH = 6;

const EmailVerification: React.FC<EmailVerificationProps> = ({
  email,
  onVerified,
  onNavigateLogin,
}) => {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [resending, setResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

  // ── Handle individual digit input ──
  const handleChange = (index: number, value: string) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError('');

    // Auto-advance to next input
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits filled
    if (value && index === OTP_LENGTH - 1) {
      const fullOtp = newOtp.join('');
      if (fullOtp.length === OTP_LENGTH) {
        handleVerify(fullOtp);
      }
    }
  };

  // ── Handle backspace navigation ──
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // ── Handle paste ──
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);

    // Focus last filled input or submit
    const nextIndex = Math.min(pastedData.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();

    if (pastedData.length === OTP_LENGTH) {
      handleVerify(pastedData);
    }
  };

  // ── Verify OTP ──
  const handleVerify = async (code: string) => {
    setVerifying(true);
    setError('');
    setMessage('');

    try {
      const result = await api.verifyOTP(email, code);
      if (result.success && result.data) {
        setMessage('Verified successfully!');
        // Short delay for user feedback, then navigate
        setTimeout(() => {
          onVerified(result.data.token, result.data.user);
        }, 800);
      } else {
        setError(result.error || 'Verification failed');
        setOtp(Array(OTP_LENGTH).fill(''));
        inputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Verification failed');
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  // ── Resend handler ──
  const handleResend = async () => {
    if (resendTimer > 0 || resending) return;

    setResending(true);
    setError('');
    setMessage('');

    try {
      const result = await api.resendVerification(email);
      if (result.success) {
        setMessage('New code sent! Check your inbox.');
        setOtp(Array(OTP_LENGTH).fill(''));
        setResendTimer(60); // Reset timer to 60 seconds
        inputRefs.current[0]?.focus();
      } else {
        setError(result.error || 'Failed to resend code');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  // Mask email (j••n@example.com)
  const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, (_m, a, b, c) => {
    return a + b.replace(/./g, '•') + c;
  });

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card">
        <div className="auth-left-pane">
          <img src={bgImage} alt="VR Technology" />
          <div className="auth-logo-overlay">
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 12c-2-2.5-4.5-4-7-4-3.31 0-6 2.69-6 6s2.69 6 6 6c2.5 0 5-1.5 7-4 2 2.5 4.5 4 7 4 3.31 0 6-2.69 6-6s-2.69-6-6-6c-2.5 0-5 1.5-7 4z"/>
            </svg>
          </div>
        </div>

        <div className="auth-right-pane" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          {/* User Provided Email Icon (SVG) */}
          <div style={{ marginBottom: '24px' }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 7.00005L10.2 11.65C11.2667 12.45 12.7333 12.45 13.8 11.65L20 7" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="#000" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>

          <h1 className="auth-header" style={{ textAlign: 'center', marginBottom: '10px', fontSize: '32px', fontWeight: 900, letterSpacing: '-0.8px' }}>Enter Verification Code</h1>

          <p style={{ color: '#888', fontSize: '15px', lineHeight: 1.6, marginBottom: '4px', fontWeight: 600 }}>
            We've sent a 6-digit code to
          </p>
          <p style={{ color: '#000', fontSize: '16px', fontWeight: 800, marginBottom: '32px', letterSpacing: '0.3px' }}>
            {maskedEmail}
          </p>

          {/* OTP Input Boxes */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }} onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={verifying}
                style={{
                  width: '52px',
                  height: '60px',
                  textAlign: 'center',
                  fontSize: '26px',
                  fontWeight: 800,
                  fontFamily: "'Inter', sans-serif",
                  borderRadius: '14px',
                  border: error ? '2px solid #ff6b6b' : digit ? '2px solid #000' : '2px solid #e0e3e8',
                  background: '#f8f9fa',
                  color: '#1a2433',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  caretColor: '#000',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#000';
                  e.target.style.boxShadow = '0 0 0 3px rgba(0,0,0,0.08)';
                }}
                onBlur={(e) => {
                  if (!digit) {
                    e.target.style.borderColor = '#e0e3e8';
                  }
                  e.target.style.boxShadow = 'none';
                }}
              />
            ))}
          </div>

          {/* Timer / Info */}
          <p style={{ color: '#aaa', fontSize: '12px', marginBottom: '24px', fontWeight: 500, letterSpacing: '0.2px' }}>
            Code expires in 10 minutes
          </p>

          {error && (
            <div style={{
              background: 'rgba(255, 107, 107, 0.1)',
              color: '#ff6b6b',
              padding: '10px 20px',
              borderRadius: '12px',
              fontSize: '13px',
              marginBottom: '16px',
              width: '100%',
              maxWidth: '380px',
            }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{
              background: 'rgba(0, 210, 160, 0.1)',
              color: '#00d2a0',
              padding: '10px 20px',
              borderRadius: '12px',
              fontSize: '13px',
              marginBottom: '16px',
              width: '100%',
              maxWidth: '380px',
            }}>
              {message}
            </div>
          )}

          {/* Verify Button */}
          <button
            className="auth-submit-btn"
            style={{ maxWidth: '380px', marginBottom: '12px' }}
            onClick={() => handleVerify(otp.join(''))}
            disabled={verifying || otp.join('').length !== OTP_LENGTH}
          >
            {verifying ? 'Verifying...' : 'Verify Code'}
          </button>

          {/* Resend */}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || resendTimer > 0}
            style={{
              background: 'none',
              border: 'none',
              color: resendTimer > 0 ? '#999' : '#555',
              fontSize: '14px',
              fontWeight: 600,
              cursor: resendTimer > 0 ? 'not-allowed' : 'pointer',
              padding: '8px',
              fontFamily: "'Inter', sans-serif",
              letterSpacing: '0.1px',
            }}
          >
            {resending 
              ? 'Sending...' 
              : resendTimer > 0 
                ? `Didn't receive the code? Resend in ${resendTimer}s`
                : "Didn't receive the code? Resend"}
          </button>

          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <p className="auth-subtitle" style={{ marginBottom: 0 }}>
              Wrong email? <button type="button" onClick={onNavigateLogin}>Go back</button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
