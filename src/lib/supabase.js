import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isMissingConfig =
    !supabaseUrl ||
    supabaseUrl === 'https://your-project-ref.supabase.co' ||
    !supabaseAnonKey ||
    supabaseAnonKey === 'your-anon-key-here';

if (isMissingConfig) {
    console.warn(
        '[Kaamgar] ⚠️  Supabase is not configured yet.\n' +
        '  1. Open the .env file at your project root.\n' +
        '  2. Replace the placeholder values with your real Supabase URL and anon key.\n' +
        '  3. Get them from: https://supabase.com → Your Project → Settings → API\n' +
        '  4. Restart the dev server after saving .env'
    );
}

// Export a null-safe client: if config is missing, supabase will be null
// and AuthContext will show a clear error instead of crashing.
export const supabase = isMissingConfig
    ? null
    : createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
        }
    });

export const isSupabaseConfigured = !isMissingConfig;
