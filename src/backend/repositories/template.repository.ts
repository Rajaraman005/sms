// ============================================================
// Template Repository — Supabase (multi-tenant via user_id)
// ============================================================
import { supabase } from '../database/supabase';
import { Template } from '../../shared/types';

export class TemplateRepository {
  async findAll(userId: number): Promise<Template[]> {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch templates: ${error.message}`);
    return (data || []).map(this.normalizeVariables);
  }

  async findById(id: number, userId: number): Promise<Template | null> {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    return this.normalizeVariables(data);
  }

  async create(userId: number, name: string, body: string, variables: string[]): Promise<Template> {
    const { data, error } = await supabase
      .from('templates')
      .insert({ user_id: userId, name, body, variables: JSON.stringify(variables) })
      .select('*')
      .single();

    if (error) throw new Error(`Failed to create template: ${error.message}`);
    return this.normalizeVariables(data!);
  }

  async update(id: number, userId: number, name: string, body: string, variables: string[]): Promise<Template | null> {
    const { data, error } = await supabase
      .from('templates')
      .update({ name, body, variables: JSON.stringify(variables), updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) return null;
    return this.normalizeVariables(data!);
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const { error } = await supabase
      .from('templates')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    return !error;
  }

  async count(userId: number): Promise<number> {
    const { count, error } = await supabase
      .from('templates')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) return 0;
    return count || 0;
  }

  private normalizeVariables(template: any): Template {
    if (template.variables && typeof template.variables !== 'string') {
      template.variables = JSON.stringify(template.variables);
    }
    return template as Template;
  }
}

export const templateRepository = new TemplateRepository();
