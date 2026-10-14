import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";

type RoleRow = { roles?: { name?: string } | { name?: string }[] | null } | null;

/** Supabase 關聯查詢的 roles 可能是物件或陣列 */
function roleNameOf(row: RoleRow): string | undefined {
    const roles = row?.roles;
    return Array.isArray(roles) ? roles[0]?.name : roles?.name;
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;
        const body = await request.json();

        if (body.is_suspended === undefined && body.role === undefined) {
            return NextResponse.json({ message: apiStr.invalidUserPayload }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // Prevent performing actions on other admins
        const { data: targetRoleData } = await supabase
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", targetId)
            .maybeSingle();

        const isTargetAdmin = roleNameOf(targetRoleData) === "admin";
        if (isTargetAdmin && targetId !== user.id) {
            return NextResponse.json({ message: apiStr.cannotModifyOtherAdmins }, { status: 403 });
        }

        // 1) Handle is_suspended update
        if (body.is_suspended !== undefined) {
            if (typeof body.is_suspended !== "boolean") {
                return NextResponse.json({ message: apiStr.invalidSuspendedValue }, { status: 400 });
            }

            if (targetId === user.id) {
                return NextResponse.json({ message: apiStr.cannotSuspendSelf }, { status: 400 });
            }

            // Get beforeData for audit logging
            const { data: beforeUser } = await supabase
                .from("users")
                .select("is_suspended")
                .eq("id", targetId)
                .maybeSingle();

            const beforeData = { is_suspended: beforeUser?.is_suspended ?? false };
            const afterData = { is_suspended: body.is_suspended };

            const { error } = await supabase
                .from("users")
                .update({ is_suspended: body.is_suspended })
                .eq("id", targetId);

            if (error) throw error;

            // Audit log for suspension UPDATE
            const { writeAuditLog } = await import("@/lib/auditLogger");
            await writeAuditLog(user.id, "UPDATE", "users", targetId, beforeData, afterData);
        }

        // 2) Handle role update
        if (body.role !== undefined) {
            const validRoles = ["admin", "editor", "viewer"];
            if (!validRoles.includes(body.role)) {
                return NextResponse.json({ message: apiStr.invalidRole }, { status: 400 });
            }

            if (body.role === "admin") {
                return NextResponse.json({ message: apiStr.cannotPromoteToAdmin }, { status: 403 });
            }

            if (targetId === user.id) {
                return NextResponse.json({ message: apiStr.cannotChangeOwnRole }, { status: 400 });
            }

            // Find target role's ID
            const { data: roleRow, error: roleError } = await supabase
                .from("roles")
                .select("id")
                .eq("name", body.role)
                .maybeSingle();
            if (roleError) throw roleError;
            if (!roleRow) {
                return NextResponse.json({ message: apiStr.roleNotFound }, { status: 400 });
            }

            // Get before data from user_roles
            const { data: beforeUserRole } = await supabase
                .from("user_roles")
                .select("role_id")
                .eq("user_id", targetId)
                .maybeSingle();

            const beforeData = { role_id: beforeUserRole?.role_id || null };
            const afterData = { role_id: roleRow.id };

            // Check if user has an existing role row
            if (beforeUserRole) {
                const { error: updateError } = await supabase
                    .from("user_roles")
                    .update({ role_id: roleRow.id })
                    .eq("user_id", targetId);
                if (updateError) throw updateError;
            } else {
                const { error: insertError } = await supabase
                    .from("user_roles")
                    .insert({ user_id: targetId, role_id: roleRow.id });
                if (insertError) throw insertError;
            }

            // Audit log for user role UPDATE
            const { writeAuditLog } = await import("@/lib/auditLogger");
            await writeAuditLog(user.id, "UPDATE", "user_roles", targetId, beforeData, afterData);
        }

        return NextResponse.json({ success: true });
    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;

        if (targetId === user.id) {
            return NextResponse.json({ message: apiStr.cannotDeleteSelf }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // Prevent performing actions on other admins
        const { data: targetRoleData } = await supabase
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", targetId)
            .maybeSingle();

        const isTargetAdmin = roleNameOf(targetRoleData) === "admin";
        if (isTargetAdmin) {
            return NextResponse.json({ message: apiStr.cannotModifyOtherAdmins }, { status: 403 });
        }

        // Get before data for delete audit log
        const { data: beforeUser } = await supabase
            .from("users")
            .select("deleted_at")
            .eq("id", targetId)
            .maybeSingle();

        const beforeData = { deleted_at: beforeUser?.deleted_at ?? null };

        const { error } = await supabase
            .from("users")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", targetId);

        if (error) throw error;

        // Log CUD
        const { writeAuditLog } = await import("@/lib/auditLogger");
        await writeAuditLog(user.id, "DELETE", "users", targetId, beforeData, null);

        return NextResponse.json({ success: true });
    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
