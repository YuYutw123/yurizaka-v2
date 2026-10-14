import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

export async function PUT(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const { username } = await request.json();
        if (!username || !username.trim()) {
            return NextResponse.json({ message: apiStr.usernameRequired }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("users")
            .update({ username: username.trim() })
            .eq("id", user.id)
            .select("id, username, email")
            .single();

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json({
            user: {
                ...data,
                role: user.role,
            },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
