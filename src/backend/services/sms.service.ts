// ============================================================
// SMS Service — Fast2SMS with Daily Limit Enforcement
// ============================================================
// Your Fast2SMS credentials, your Supabase, your control.
// Daily limits per user prevent any single customer from
// burning through your entire SMS wallet.
// ============================================================
import axios from 'axios';
import { settingsRepository } from '../repositories/settings.repository';
import { supabase } from '../database/supabase';
import logger from '../utils/logger';

const FAST2SMS_BASE_URL = 'https://www.fast2sms.com/dev/bulkV2';

async function getSettings() {
  const settings = await settingsRepository.getAll();
  return {
    authKey: settings.fast2sms_api_key || '',
    route: settings.fast2sms_route || 'q',
    senderId: settings.fast2sms_sender_id || '',
    templateId: settings.fast2sms_template_id || '',
  };
}

/**
 * Check if a user has exceeded their daily SMS limit.
 * Returns { allowed, sent, limit, remaining }
 */
export async function checkUserDailyLimit(userId: number): Promise<{
  allowed: boolean; sent: number; limit: number; remaining: number;
}> {
  // Get user's personal limit (or fall back to global setting)
  const { data: user } = await supabase
    .from('users')
    .select('daily_sms_limit')
    .eq('id', userId)
    .single();

  let limit = user?.daily_sms_limit || 500;

  // Also check global limit from settings
  const globalLimit = await settingsRepository.get('daily_sms_limit');
  if (globalLimit) {
    limit = Math.min(limit, parseInt(globalLimit, 10));
  }

  const { data } = await supabase.rpc('user_sms_sent_today', { p_user_id: userId });
  const sent = typeof data === 'number' ? data : 0;

  return {
    allowed: sent < limit,
    sent,
    limit,
    remaining: Math.max(0, limit - sent),
  };
}

/**
 * Send a single SMS via Fast2SMS
 */
export async function sendSms(
  phone: string,
  message: string,
  userId?: number
): Promise<{ success: boolean; response: string }> {
  const { authKey, route, senderId, templateId } = await getSettings();

  if (!authKey) {
    return { success: false, response: 'Fast2SMS API key not configured' };
  }

  // Enforce daily limit if userId provided
  if (userId) {
    const limitCheck = await checkUserDailyLimit(userId);
    if (!limitCheck.allowed) {
      logger.warn(`[SMS] User ${userId} hit daily limit (${limitCheck.sent}/${limitCheck.limit})`);
      return {
        success: false,
        response: `Daily SMS limit reached (${limitCheck.sent}/${limitCheck.limit}). Contact admin to increase your limit.`,
      };
    }
  }

  const cleanPhone = phone.replace(/[\s\-\+]/g, '').replace(/^91/, '');

  try {
    let payload: Record<string, any>;

    if (route === 'dlt' && templateId) {
      payload = {
        route: 'dlt',
        sender_id: senderId,
        message: templateId,
        variables_values: message,
        flash: 0,
        numbers: cleanPhone,
      };
    } else {
      payload = {
        route: 'q',
        message: message,
        flash: 0,
        numbers: cleanPhone,
      };
    }

    const response = await axios.post(FAST2SMS_BASE_URL, payload, {
      headers: {
        'authorization': authKey,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    const data = response.data;

    if (data.return === true) {
      logger.info(`[SMS] Sent to ${cleanPhone} | Request ID: ${data.request_id}`);
      return {
        success: true,
        response: JSON.stringify({ request_id: data.request_id, message: data.message }),
      };
    } else {
      logger.error(`[SMS] Failed for ${cleanPhone}: ${JSON.stringify(data)}`);
      return { success: false, response: JSON.stringify(data) };
    }
  } catch (error: any) {
    const errMsg = error.response?.data?.message || error.message;
    logger.error(`[SMS] Error sending to ${cleanPhone}: ${errMsg}`);
    return {
      success: false,
      response: typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg),
    };
  }
}

/**
 * Test the Fast2SMS connection — checks wallet balance
 */
export async function testConnection(): Promise<{ success: boolean; message: string }> {
  const { authKey } = await getSettings();

  if (!authKey) {
    return { success: false, message: 'Fast2SMS API key is not configured' };
  }

  try {
    const response = await axios.get('https://www.fast2sms.com/dev/wallet', {
      headers: { 'authorization': authKey },
      timeout: 10000,
    });

    if (response.data.return === true) {
      return {
        success: true,
        message: `Connected! Wallet balance: ₹${response.data.wallet}`,
      };
    } else {
      return { success: false, message: response.data.message || 'Connection failed' };
    }
  } catch (error: any) {
    const errMsg = error.response?.data?.message || error.message;
    return { success: false, message: typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg) };
  }
}
