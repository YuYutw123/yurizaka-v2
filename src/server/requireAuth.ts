import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import type { UserRole } from "@/types/user";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

const secret = process.env.JWT_SECRET ?? "";

export async function requireAuth() {
    const cookiesHeader = await cookies();
    const token = cookiesHeader.get("token")?.value;
    if (!token) throw new Error("UNAUTHORIZED");
    try {
        const decoded = jwt.verify(token, secret) as { id: string; role: UserRole };
        
        const supabase = getSupabaseAdmin();
        const { data } = await supabase.from("users").select("is_suspended").eq("id", decoded.id).single();
        
        return {
            ...decoded,
            is_suspended: data?.is_suspended ?? false
        };
    } catch {
        throw new Error("UNAUTHORIZED");
    }
}