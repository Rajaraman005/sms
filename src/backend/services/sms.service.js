"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.smsService = exports.SmsService = void 0;
// ============================================================
// SMS Service — MSG91 Integration (World-Class)
// ============================================================
const axios_1 = __importDefault(require("axios"));
const settings_repository_1 = require("../repositories/settings.repository");
const logger_1 = __importDefault(require("../utils/logger"));
class SmsService {
    constructor() {
        this.client = axios_1.default.create({
            baseURL: 'https://control.msg91.com/api/v5',
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
    /**
     * Send SMS using MSG91 Flow API
     */
    async sendSms(phone, message, variables = {}) {
        const settings = settings_repository_1.settingsRepository.getAll();
        if (!settings.msg91_auth_key) {
            throw new Error('MSG91 auth key not configured. Please go to Settings.');
        }
        try {
            // MSG91 Flow API
            const payload = {
                template_id: settings.msg91_template_id,
                short_url: '0',
                recipients: [
                    {
                        mobiles: this.formatPhoneForMsg91(phone),
                        ...variables,
                    },
                ],
            };
            // If no MSG91 template ID configured, use send-sms endpoint (for simple / transactional)
            if (!settings.msg91_template_id) {
                // Use Send OTP / Transactional SMS fallback
                const smsPayload = {
                    sender: settings.msg91_sender_id || 'SMSDSK',
                    route: '4', // Transactional
                    country: '91',
                    sms: [
                        {
                            message: message,
                            to: [phone.replace(/\+/g, '')],
                        },
                    ],
                };
                const response = await this.client.post('/flow/', smsPayload, {
                    headers: {
                        authkey: settings.msg91_auth_key,
                    },
                });
                logger_1.default.info(`SMS sent to ${phone}`, { response: response.data });
                return {
                    success: response.data.type === 'success' || response.status === 200,
                    response: JSON.stringify(response.data),
                    requestId: response.data.request_id,
                };
            }
            const response = await this.client.post('/flow/', payload, {
                headers: {
                    authkey: settings.msg91_auth_key,
                },
            });
            const data = response.data;
            logger_1.default.info(`SMS sent to ${phone} via Flow API`, {
                type: data.type,
                message: data.message,
                requestId: data.request_id,
            });
            return {
                success: data.type === 'success' || response.status === 200,
                response: JSON.stringify(data),
                requestId: data.request_id,
            };
        }
        catch (error) {
            const errorMessage = error.response?.data?.message || error.message;
            logger_1.default.error(`SMS failed to ${phone}: ${errorMessage}`, {
                status: error.response?.status,
                data: error.response?.data,
            });
            return {
                success: false,
                response: JSON.stringify({
                    error: errorMessage,
                    status: error.response?.status,
                }),
            };
        }
    }
    /**
     * Test MSG91 connection
     */
    async testConnection() {
        const settings = settings_repository_1.settingsRepository.getAll();
        if (!settings.msg91_auth_key) {
            return { success: false, message: 'Auth key not configured' };
        }
        try {
            // Use MSG91 balance API to verify connection
            const response = await this.client.get('/balance.php', {
                params: { authkey: settings.msg91_auth_key },
            });
            return {
                success: true,
                message: `Connection successful. Response: ${JSON.stringify(response.data)}`,
            };
        }
        catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || error.message,
            };
        }
    }
    /**
     * Format phone number for MSG91 (country code + number, no + prefix)
     */
    formatPhoneForMsg91(phone) {
        let cleaned = phone.replace(/[\s\-\(\)]/g, '');
        if (cleaned.startsWith('+')) {
            cleaned = cleaned.substring(1);
        }
        if (!cleaned.startsWith('91') && cleaned.length === 10) {
            cleaned = '91' + cleaned;
        }
        return cleaned;
    }
}
exports.SmsService = SmsService;
exports.smsService = new SmsService();
