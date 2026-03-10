// ============================================================
// SMS Queue Repository — Supabase (multi-tenant via user_id)
// ============================================================
import { supabase } from '../database/supabase';
import { SmsQueueItem, QueueStatus } from '../../shared/types';

export class QueueRepository {
  async enqueue(items: Omit<SmsQueueItem, 'id' | 'created_at'>[]): Promise<number[]> {
    if (items.length === 0) return [];

    const rows = items.map(item => ({
      user_id: item.user_id,
      contact_id: item.contact_id,
      template_id: item.template_id,
      phone_number: item.phone_number,
      message: item.message,
      status: item.status || 'queued',
      retry_count: item.retry_count || 0,
      max_retries: item.max_retries || 3,
      scheduled_at: item.scheduled_at || null,
    }));

    const ids: number[] = [];
    for (const row of rows) {
      const { data, error } = await supabase
        .from('sms_queue')
        .upsert(row, { onConflict: 'contact_id,template_id', ignoreDuplicates: true })
        .select('id');

      if (!error && data && data.length > 0) {
        ids.push(data[0].id);
      }
    }

    return ids;
  }

  async pickBatch(batchSize: number = 10): Promise<SmsQueueItem[]> {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('sms_queue')
      .select('*')
      .eq('status', 'queued')
      .or(`scheduled_at.is.null,scheduled_at.lte.${now}`)
      .order('created_at', { ascending: true })
      .limit(batchSize);

    if (error) return [];
    return data || [];
  }

  async updateStatus(id: number, status: string): Promise<void> {
    await supabase
      .from('sms_queue')
      .update({ status })
      .eq('id', id);
  }

  async incrementRetry(id: number): Promise<void> {
    const { data } = await supabase
      .from('sms_queue')
      .select('retry_count')
      .eq('id', id)
      .single();

    const currentRetry = data?.retry_count ?? 0;

    await supabase
      .from('sms_queue')
      .update({ retry_count: currentRetry + 1, status: 'queued' })
      .eq('id', id);
  }

  async markFailed(id: number): Promise<void> {
    await supabase
      .from('sms_queue')
      .update({ status: 'failed' })
      .eq('id', id);
  }

  async getStatus(userId?: number): Promise<QueueStatus> {
    if (userId) {
      const { data, error } = await supabase.rpc('queue_status', { p_user_id: userId });
      if (error || !data) return { total: 0, queued: 0, sending: 0, sent: 0, failed: 0, progress: 0 };
      return data as QueueStatus;
    }

    // Global status (for queue worker)
    const { data, error } = await supabase
      .from('sms_queue')
      .select('status');

    if (error || !data) return { total: 0, queued: 0, sending: 0, sent: 0, failed: 0, progress: 0 };

    const total = data.length;
    const queued = data.filter(r => r.status === 'queued').length;
    const sending = data.filter(r => r.status === 'sending').length;
    const sent = data.filter(r => r.status === 'sent').length;
    const failed = data.filter(r => r.status === 'failed').length;

    return {
      total, queued, sending, sent, failed,
      progress: total === 0 ? 0 : Math.round(((sent + failed) / total) * 100),
    };
  }

  async clearCompleted(): Promise<number> {
    const { data } = await supabase
      .from('sms_queue')
      .delete()
      .in('status', ['sent', 'failed'])
      .select('id');

    return data?.length || 0;
  }

  async getFailedForRetry(maxRetries: number): Promise<SmsQueueItem[]> {
    const { data, error } = await supabase
      .from('sms_queue')
      .select('*')
      .eq('status', 'failed')
      .lt('retry_count', maxRetries)
      .order('created_at', { ascending: true });

    if (error) return [];
    return data || [];
  }
}

export const queueRepository = new QueueRepository();
