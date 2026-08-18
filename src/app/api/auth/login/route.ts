import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { signToken } from "@/lib/jwt";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

function getAdminEmailAllowlist() {
    const single = process.env.ADMIN_EMAIL?.trim();
    const list = process.env.ADMIN_EMAILS?.trim();
    const raw = [single, list].filter(Boolean).join(",");
    return raw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
}

function isAllowedAdminEmail(email: string | undefined | null) {
    if (!email) return false;
    const allowlist = getAdminEmailAllowlist();
    if (allowlist.length === 0) return false;
    return allowlist.includes(email.toLowerCase());
}

function getSupabaseServerClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) return null;
    return createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
    });
}

export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));

    // OAuth (Supabase) flow: client sends access_token after Google login
    if (typeof body?.access_token === "string" && body.access_token.length > 0) {
        const supabase = getSupabaseServerClient();
        if (!supabase) {
            console.error("Missing Supabase env vars");
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
        }

        const { data, error } = await supabase.auth.getUser(body.access_token);
        if (error || !data?.user) {
            return NextResponse.json({ message: "Invalid access token" }, { status: 401 });
        }

        const email = data.user.email ?? null;

        const supabaseAdmin = getSupabaseAdmin();
        const { data: roleData } = await supabaseAdmin
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", data.user.id)
            .maybeSingle();
        const userRole = ((roleData as { roles?: { name?: string } } | null)?.roles?.name || "viewer") as import("@/types/user").UserRole;

        const token = signToken({ id: data.user.id, role: userRole });
        const res = NextResponse.json({ id: data.user.id, role: userRole, email });
        res.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });
        return res;
    }

    // Legacy username/password login (kept for compatibility)
    const { username, password } = body as { username?: string; password?: string };
    const user = await authenticate(username ?? "", password ?? "");
    if (!user) return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

    const token = signToken(user);
    const res = NextResponse.json({ id: user.id, role: user.role });
    res.cookies.set("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
}