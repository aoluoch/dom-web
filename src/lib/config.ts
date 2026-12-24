/**
 * Both values are public by design: every visitor's browser needs them, and the
 * database's own rules protect the data. The defaults keep the live site working
 * if a host is missing its settings. Never put a secret or service_role key here.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://romqeljmwfytsyxrreob.supabase.co"
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_L79odha1dEj2rLhKIj1nKQ_nTA5GVoP"
