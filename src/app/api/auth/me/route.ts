/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiFallbacks as apiFb } from "@/lib/strings";

export async function GET(request: Request) {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const token = cookieHeader.match(/token=([^;]+)/)?.[1];
    if (!token) return NextResponse.json({ user: null }, { status: 401 });

    try {
        const payload = verifyToken(token);
        if (!payload?.id) {
            return NextResponse.json({ user: null }, { status: 401 });
        }

        const supabase = getSupabaseAdmin();
        const [userRes, roleRes, authUserRes] = await Promise.all([
            supabase.from("users").select("username, email, is_suspended").eq("id", payload.id).maybeSingle(),
            supabase.from("user_roles").select("roles(name)").eq("user_id", payload.id).maybeSingle(),
            supabase.auth.admin.getUserById(payload.id).catch(() => ({ data: { user: null }, error: null })),
        ]);

        const dbUser = userRes.data;
        const role = (roleRes.data as any)?.roles?.name || "viewer";
        const avatarUrl = authUserRes.data?.user?.user_metadata?.avatar_url || authUserRes.data?.user?.user_metadata?.picture || null;

        return NextResponse.json({
            user: {
                id: payload.id,
                role,
                username: dbUser?.username || dbUser?.email || apiFb.user,
                email: dbUser?.email || "",
                is_suspended: dbUser?.is_suspended || false,
                avatarUrl,
            },
        });
    } catch {
        return NextResponse.json({ user: null }, { status: 401 });
    }
}