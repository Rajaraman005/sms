// ============================================================
// Supabase Frontend Client (Anon Key only)
// ============================================================
import { createClient } from '@supabase/supabase-js';

// We get these from the backend's settings API on load
let supabaseInstance: ReturnType<typeof createClient> | null = null;

export const initSupabaseClient = (url: string, anonKey: string) => {
  if (!url || !anonKey) return null;
  
  if (!supabaseInstance) {
    supabaseInstance = createClient(url, anonKey);
  }
  return supabaseInstance;
};

export const getSupabaseClient = () => supabaseInstance;
