import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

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
        const [userRes, roleRes] = await Promise.all([
            supabase.from("users").select("username, email, is_suspended").eq("id", payload.id).maybeSingle(),
            supabase.from("user_roles").select("roles(name)").eq("user_id", payload.id).maybeSingle()
        ]);
        console.log("=== Supabase Debug ===");
        console.log("userRes:", JSON.stringify(userRes, null, 2));

        const dbUser = userRes.data;
        const role = (roleRes.data as any)?.roles?.name || "viewer";

        return NextResponse.json({
            user: {
                id: payload.id,
                role,
                username: dbUser?.username || dbUser?.email || "使用者",
                email: dbUser?.email || "",
                is_suspended: dbUser?.is_suspended || false,
            },
        });
    } catch {
        return NextResponse.json({ user: null }, { status: 401 });
    }
}