import { createClient } from "@supabase/supabase-js";

// Public, safe-to-ship values. The anon key is designed to be exposed in the
// browser — Row-Level Security (see supabase/migrations) is what protects data.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey)
  : null;
