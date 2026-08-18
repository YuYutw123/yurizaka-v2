/* eslint-disable @typescript-eslint/no-explicit-any */
import bcrypt from "bcryptjs";
import type { User, UserRole } from "@/types/user";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function ensureAdminExists() {
    // MariaDB bootstrap removed. In Supabase, create your admin via Google allowlist
    // or insert a row into public.users manually if you still use password login.
    return;
}

export async function authenticate(username: string, password: string) {
    await ensureAdminExists();
    const supabase = getSupabaseAdmin();
    const { data: dbUser, error } = await supabase
        .from("users")
        .select("id, password_hash")
        .eq("username", username)
        .maybeSingle();
    if (error) throw new Error(error.message);
    if (!dbUser) return null;

    const ok = await bcrypt.compare(password, (dbUser as { password_hash: string }).password_hash);
    if (!ok) return null;

    const { data: roleData } = await supabase
        .from("user_roles")
        .select("roles(name)")
        .eq("user_id", dbUser.id)
        .maybeSingle();
    const role = (roleData as any)?.roles?.name || "viewer";

    return { id: dbUser.id, role: role as UserRole };
}