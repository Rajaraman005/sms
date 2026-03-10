// ============================================================
// Supabase Client — Single-instance, backend-only connection
// ============================================================
// Uses service_role_key from .env — bypasses RLS for full access.
// This key NEVER leaves the backend process.
// ============================================================
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import logger from '../utils/logger';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

let _client: SupabaseClient | null = null;

function buildClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!url) logger.warn('[Supabase] SUPABASE_URL not set — database operations will fail');
  if (!key) logger.warn('[Supabase] SUPABASE_SERVICE_ROLE_KEY not set — database operations will fail');

  logger.info(`[Supabase] Initializing client → ${url ? url.substring(0, 30) + '...' : '(empty)'}`);

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    db: { schema: 'public' },
  });
}

/**
 * Lazy-initialized Supabase client via Proxy.
 * Always points to the current client instance.
 */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!_client) _client = buildClient();
    const value = (_client as any)[prop];
    if (typeof value === 'function') return value.bind(_client);
    return value;
  },
});

/**
 * Health check — verifies Supabase connection
 */
export async function checkConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    const url = process.env.SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

    if (!url || !key) {
      return { connected: false, message: 'Supabase credentials not configured in .env' };
    }

    const { error } = await supabase.from('settings').select('key').limit(1);

    if (error) {
      logger.error(`[Supabase] Connection error: ${error.message}`);
      return { connected: false, message: `Connection failed: ${error.message}` };
    }

    logger.info('[Supabase] Connected successfully');
    return { connected: true, message: 'Connected to Supabase' };
  } catch (err: any) {
    logger.error(`[Supabase] Connection error: ${err.message}`);
    return { connected: false, message: `Connection error: ${err.message}` };
  }
}

/**
 * Create anon client for frontend Realtime subscriptions (read-only via RLS)
 */
export function createAnonClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
