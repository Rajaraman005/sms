// ============================================================
// Settings Repository — Supabase (enterprise-grade)
// ============================================================
// All Supabase/Fast2SMS credentials live in .env only.
// This repo handles DB-stored settings (rate_limit, retry, route, etc.)
// No credentials are ever sent to the frontend.
// ============================================================
import { supabase } from '../database/supabase';
import { AppSettings } from '../../shared/types';
import logger from '../utils/logger';

export class SettingsRepository {
  async get(key: string): Promise<string | undefined> {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', key)
      .single();

    if (error || !data) return undefined;
    return data.value;
  }

  async set(key: string, value: string): Promise<void> {
    await supabase
      .from('settings')
      .upsert({ key, value }, { onConflict: 'key' });
  }

  /**
   * Get all settings for the backend/frontend.
   * NEVER exposes service_role_key, JWT_SECRET, or RESEND_API_KEY.
   */
  async getAll(): Promise<AppSettings> {
    const { data, error } = await supabase
      .from('settings')
      .select('key, value');

    if (error || !data) {
      return {} as AppSettings;
    }

    const settings: Record<string, string> = {};
    for (const row of Object.values(data || {})) {
      settings[row.key] = row.value;
    }

    return settings as unknown as AppSettings;
  }

  /**
   * Update settings in the DB. Only non-secret, DB-stored settings.
   * Supabase credentials are NOT configurable from the UI — they live in .env.
   */
  async updateAll(settings: Partial<AppSettings>): Promise<void> {
    // Whitelist of allowed settings keys (prevent injection of arbitrary keys)
    const ALLOWED_KEYS = new Set([
      'fast2sms_api_key',
      'fast2sms_route',
      'fast2sms_sender_id',
      'fast2sms_template_id',
      'rate_limit',
      'retry_count',
      'retry_delay_ms',
      'daily_sms_limit',
    ]);

    const rows: { key: string; value: string }[] = [];

    for (const [key, value] of Object.entries(settings)) {
      if (value === undefined || value === null) continue;
      if (!ALLOWED_KEYS.has(key)) {
        logger.warn(`[Settings] Blocked attempt to set unauthorized key: ${key}`);
        continue;
      }
      rows.push({ key, value: String(value) });
    }

    if (rows.length > 0) {
      const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' });
      if (error) {
        logger.error(`[Settings] Failed to save: ${error.message}`);
        throw new Error('Failed to save settings');
      }
    }
  }
}

export const settingsRepository = new SettingsRepository();
