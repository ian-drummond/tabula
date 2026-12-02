import { createClient } from "@supabase/supabase-js";

// Works with our own names (VITE_*) or the ones the Vercel ↔ Supabase integration sets (NEXT_PUBLIC_*).
const env = import.meta.env as Record<string, string | undefined>;
const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const configured = !!(url && anon);
/* for calls supabase-js doesn't make for us (the assistant's streamed answer) */
export const supabaseUrl = url || "http://localhost";
export const supabaseKey = anon || "missing";
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
