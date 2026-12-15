// MALO VTC - Supabase Configuration
// Developed by GODZYA GROUP

const SUPABASE_URL =
    "https://emaoxagsjukwnjjowycz.supabase.co";

const SUPABASE_KEY =
    "PASTE_YOUR_PUBLISHABLE_KEY_HERE";

const maloSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storageKey: "malo-vtc-auth"
        }
    }
);

window.maloSupabase = maloSupabase;
