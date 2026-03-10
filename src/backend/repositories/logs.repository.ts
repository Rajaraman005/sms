// ============================================================
// SMS Logs Repository — Supabase (multi-tenant via user_id)
// ============================================================
import { supabase } from '../database/supabase';
import { SmsLog, DailySmsStat } from '../../shared/types';

export class LogsRepository {
  async findAll(userId: number, filters: {
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ logs: SmsLog[]; total: number }> {
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    let query = supabase
      .from('sms_logs')
      .select('*, contacts!left(name, vehicle_number)', { count: 'exact' })
      .eq('user_id', userId);

    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.dateFrom) {
      query = query.gte('created_at', filters.dateFrom);
    }
    if (filters.dateTo) {
      query = query.lte('created_at', filters.dateTo + 'T23:59:59');
    }
    if (filters.search) {
      query = query.or(`phone_number.ilike.%${filters.search}%,message.ilike.%${filters.search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) throw new Error(`Failed to fetch logs: ${error.message}`);

    const logs = (data || []).map((row: any) => ({
      ...row,
      contact_name: row.contacts?.name || null,
      vehicle_number: row.contacts?.vehicle_number || null,
      contacts: undefined,
    })) as SmsLog[];

    return { logs, total: count || 0 };
  }

  async create(log: {
    user_id: number;
    contact_id: number;
    template_id: number;
    phone_number: string;
    message: string;
    status: string;
    provider_response?: string;
    retry_count?: number;
    sms_cost?: number;
  }): Promise<number> {
    const { data, error } = await supabase
      .from('sms_logs')
      .insert({
        user_id: log.user_id,
        contact_id: log.contact_id,
        template_id: log.template_id,
        phone_number: log.phone_number,
        message: log.message,
        status: log.status,
        provider_response: log.provider_response || null,
        retry_count: log.retry_count || 0,
        sms_cost: log.sms_cost || 0,
        sent_at: log.status === 'sent' ? new Date().toISOString() : null,
      })
      .select('id')
      .single();

    if (error) throw new Error(`Failed to create log: ${error.message}`);
    return data!.id;
  }

  async updateStatus(id: number, status: string, providerResponse?: string): Promise<void> {
    const update: Record<string, any> = {
      status,
      provider_response: providerResponse || null,
    };

    if (status === 'sent') {
      update.sent_at = new Date().toISOString();
    }

    await supabase
      .from('sms_logs')
      .update(update)
      .eq('id', id);
  }

  async getSentToday(userId?: number): Promise<number> {
    const today = new Date().toISOString().split('T')[0];

    let query = supabase
      .from('sms_logs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')
      .gte('sent_at', today + 'T00:00:00')
      .lte('sent_at', today + 'T23:59:59');

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { count } = await query;
    return count || 0;
  }

  async getFailedCount(userId: number): Promise<number> {
    const { count } = await supabase
      .from('sms_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'failed');

    return count || 0;
  }

  async getPendingCount(userId: number): Promise<number> {
    const { count } = await supabase
      .from('sms_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['queued', 'sending']);

    return count || 0;
  }

  async getDailyStats(userId: number, days: number = 7): Promise<DailySmsStat[]> {
    const { data, error } = await supabase.rpc('daily_sms_stats', {
      p_user_id: userId,
      days_back: days,
    });

    if (error || !data) return [];
    return data as DailySmsStat[];
  }

  async getForExport(userId: number, type: 'all' | 'failed'): Promise<any[]> {
    let query = supabase
      .from('sms_logs')
      .select('phone_number, message, status, provider_response, retry_count, sms_cost, sent_at, created_at, contacts!left(name, vehicle_number)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (type === 'failed') {
      query = query.eq('status', 'failed');
    }

    const { data, error } = await query;

    if (error) return [];
    return (data || []).map((row: any) => ({
      ...row,
      contact_name: row.contacts?.name || '',
      vehicle_number: row.contacts?.vehicle_number || '',
      contacts: undefined,
    }));
  }
}

export const logsRepository = new LogsRepository();
