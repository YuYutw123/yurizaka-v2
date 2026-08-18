import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type GlobalWithSupabase = typeof globalThis & { __supabaseAdmin?: SupabaseClient };

function getEnv(name: string) {
    const value = process.env[name];
    return value && value.trim().length > 0 ? value.trim() : undefined;
}

export function getSupabaseAdmin() {
    const globalWithSupabase = globalThis as GlobalWithSupabase;
    if (globalWithSupabase.__supabaseAdmin) return globalWithSupabase.__supabaseAdmin;

    const url = getEnv("NEXT_PUBLIC_SUPABASE_URL");
    const serviceRoleKey =
        getEnv("SUPABASE_SERVICE_ROLE_KEY") ||
        getEnv("SUPABASE_SERVICE_KEY") ||
        getEnv("SUPABASE_SERVICE_ROLE");

    if (!url || !serviceRoleKey) {
        throw new Error(
            "Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"
        );
    }

    globalWithSupabase.__supabaseAdmin = createClient(url, serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
        global: {
            fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
        },
    });

    return globalWithSupabase.__supabaseAdmin;
}
