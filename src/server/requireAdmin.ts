import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

type AdminResult = { user: Awaited<ReturnType<typeof requireAuth>>; response?: undefined } | { user?: undefined; response: NextResponse };

/**
 * API 路由用：只允許未停權的 admin。
 * 通過回傳 `{ user }`，否則回傳要直接送出的 401 / 403 `{ response }`。
 */
export async function requireAdmin(): Promise<AdminResult> {
    let user: Awaited<ReturnType<typeof requireAuth>>;
    try {
        user = await requireAuth();
    } catch {
        return { response: NextResponse.json({ message: apiStr.unauthorized }, { status: 401 }) };
    }
    if (!user?.id) return { response: NextResponse.json({ message: apiStr.unauthorized }, { status: 401 }) };
    if (user.is_suspended) return { response: NextResponse.json({ message: apiStr.accountSuspended }, { status: 403 }) };
    if (user.role !== "admin") return { response: NextResponse.json({ message: apiStr.forbidden }, { status: 403 }) };
    return { user };
}
