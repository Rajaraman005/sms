// ============================================================
// Validator Utilities — Phone, Date, Contact validation
// ============================================================
import { ContactValidation } from '../../shared/types';

/**
 * Validate a phone number (relaxed — accepts 10-12 digit Indian numbers)
 */
export function validatePhoneNumber(phone: string, row: number): ContactValidation | null {
  if (!phone || phone.trim() === '') {
    return { row, field: 'PhoneNumber', message: 'Phone number is required', severity: 'error' };
  }

  // Remove spaces, dashes, plus sign
  const cleaned = phone.toString().trim().replace(/[\s\-\+]/g, '');

  // Must be only digits
  if (!/^\d+$/.test(cleaned)) {
    return { row, field: 'PhoneNumber', message: `Phone number contains invalid characters: ${cleaned}`, severity: 'error' };
  }

  // Accept: 10 digits (local), 11-12 digits (with country code 91)
  if (cleaned.length < 10 || cleaned.length > 12) {
    return { row, field: 'PhoneNumber', message: `Phone number must be 10-12 digits: ${cleaned}`, severity: 'error' };
  }

  return null;
}

/**
 * Format phone number — strip country code, keep 10 digits
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.toString().trim().replace(/[\s\-\+]/g, '');
  // If starts with 91 and is 12 digits, strip the 91
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return cleaned.substring(2);
  }
  return cleaned;
}

/**
 * Validate a date string
 */
export function validateDate(dateStr: string, fieldName: string, row: number): ContactValidation | null {
  if (!dateStr || dateStr.trim() === '') {
    return { row, field: fieldName, message: `${fieldName} is required`, severity: 'warning' };
  }

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return { row, field: fieldName, message: `Invalid date format: ${dateStr}`, severity: 'error' };
  }

  return null;
}

/**
 * Determine contact status based on end date
 */
export function getContactStatus(endDate: string): 'expired' | 'expiring' | 'valid' | 'pending' {
  if (!endDate) return 'pending';

  const end = new Date(endDate);
  const now = new Date();
  const daysUntilExpiry = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 30) return 'expiring';
  return 'valid';
}

/**
 * Validate a required field
 */
export function validateRequired(value: string, fieldName: string, row: number): ContactValidation | null {
  if (!value || value.toString().trim() === '') {
    return { row, field: fieldName, message: `${fieldName} is required`, severity: 'error' };
  }
  return null;
}
