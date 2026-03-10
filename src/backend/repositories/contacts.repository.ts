// ============================================================
// Contacts Repository — Supabase (multi-tenant via user_id)
// ============================================================
// Every query is scoped by user_id to enforce data isolation.
// User A can never see User B's contacts.
// ============================================================
import { supabase } from '../database/supabase';
import { Contact } from '../../shared/types';

const BATCH_SIZE = 500;

export class ContactsRepository {
  async findAll(userId: number, limit: number = 100, offset: number = 0): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', userId)
      .order('uploaded_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to fetch contacts: ${error.message}`);
    return data || [];
  }

  async findById(id: number, userId: number): Promise<Contact | null> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) return null;
    return data;
  }

  async findByBatchId(batchId: string, userId: number): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('batch_id', batchId)
      .eq('user_id', userId)
      .order('id', { ascending: true });

    if (error) throw new Error(`Failed to fetch batch: ${error.message}`);
    return data || [];
  }

  async findByIds(ids: number[], userId: number): Promise<Contact[]> {
    if (ids.length === 0) return [];

    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .in('id', ids)
      .eq('user_id', userId);

    if (error) throw new Error(`Failed to fetch contacts by IDs: ${error.message}`);
    return data || [];
  }

  async findExpiringOrExpired(userId: number): Promise<Contact[]> {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const cutoff = thirtyDaysFromNow.toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', userId)
      .lte('end_date', cutoff)
      .in('status', ['expiring', 'expired'])
      .order('end_date', { ascending: true });

    if (error) throw new Error(`Failed to fetch expiring contacts: ${error.message}`);
    return data || [];
  }

  async insertBatch(contacts: Omit<Contact, 'id' | 'uploaded_at'>[]): Promise<number[]> {
    const allIds: number[] = [];

    for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
      const chunk = contacts.slice(i, i + BATCH_SIZE);

      const { data, error } = await supabase
        .from('contacts')
        .insert(chunk)
        .select('id');

      if (error) throw new Error(`Batch insert failed at chunk ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`);
      if (data) allIds.push(...data.map(d => d.id));
    }

    return allIds;
  }

  async findDuplicatePhones(phones: string[], userId: number): Promise<string[]> {
    if (phones.length === 0) return [];

    const { data, error } = await supabase
      .from('contacts')
      .select('phone_number')
      .eq('user_id', userId)
      .in('phone_number', phones);

    if (error) return [];
    return [...new Set((data || []).map(r => r.phone_number))];
  }

  async count(userId: number): Promise<number> {
    const { count, error } = await supabase
      .from('contacts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) return 0;
    return count || 0;
  }

  async deleteByBatchId(batchId: string, userId: number): Promise<number> {
    const { data, error } = await supabase
      .from('contacts')
      .delete()
      .eq('batch_id', batchId)
      .eq('user_id', userId)
      .select('id');

    if (error) throw new Error(`Failed to delete batch: ${error.message}`);
    return data?.length || 0;
  }
}

export const contactsRepository = new ContactsRepository();
