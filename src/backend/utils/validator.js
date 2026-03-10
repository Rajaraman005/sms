"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePhoneNumber = validatePhoneNumber;
exports.formatPhoneNumber = formatPhoneNumber;
exports.validateDate = validateDate;
exports.getContactStatus = getContactStatus;
exports.validateRequired = validateRequired;
// ============================================================
// Validator Utilities — Phone, Date, Contact validation
// ============================================================
const libphonenumber_js_1 = require("libphonenumber-js");
/**
 * Validate a phone number using libphonenumber-js
 */
function validatePhoneNumber(phone, row) {
    if (!phone || phone.trim() === '') {
        return { row, field: 'PhoneNumber', message: 'Phone number is required', severity: 'error' };
    }
    const cleaned = phone.toString().trim();
    try {
        if (!(0, libphonenumber_js_1.isValidPhoneNumber)(cleaned, 'IN')) {
            return { row, field: 'PhoneNumber', message: `Invalid phone number: ${cleaned}`, severity: 'error' };
        }
    }
    catch {
        return { row, field: 'PhoneNumber', message: `Cannot parse phone number: ${cleaned}`, severity: 'error' };
    }
    return null;
}
/**
 * Format phone number to E.164 format
 */
function formatPhoneNumber(phone) {
    try {
        const parsed = (0, libphonenumber_js_1.parsePhoneNumber)(phone.toString().trim(), 'IN');
        return parsed?.format('E.164') || phone.trim();
    }
    catch {
        return phone.trim();
    }
}
/**
 * Validate a date string
 */
function validateDate(dateStr, fieldName, row) {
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
function getContactStatus(endDate) {
    if (!endDate)
        return 'pending';
    const end = new Date(endDate);
    const now = new Date();
    const daysUntilExpiry = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntilExpiry < 0)
        return 'expired';
    if (daysUntilExpiry <= 30)
        return 'expiring';
    return 'valid';
}
/**
 * Validate a required field
 */
function validateRequired(value, fieldName, row) {
    if (!value || value.toString().trim() === '') {
        return { row, field: fieldName, message: `${fieldName} is required`, severity: 'error' };
    }
    return null;
}
