import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;
        const body = await request.json();

        if (body.is_suspended === undefined && body.role === undefined) {
            return NextResponse.json({ message: "Invalid payload: must provide is_suspended or role" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // Prevent performing actions on other admins
        const { data: targetRoleData } = await supabase
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", targetId)
            .maybeSingle();

        // @ts-ignore
        const isTargetAdmin = targetRoleData?.roles?.name === "admin";
        if (isTargetAdmin && targetId !== user.id) {
            return NextResponse.json({ message: "不能對其他管理員進行操作" }, { status: 403 });
        }

        // 1) Handle is_suspended update
        if (body.is_suspended !== undefined) {
            if (typeof body.is_suspended !== "boolean") {
                return NextResponse.json({ message: "Invalid payload: is_suspended must be boolean" }, { status: 400 });
            }

            if (targetId === user.id) {
                return NextResponse.json({ message: "不能停權自己" }, { status: 400 });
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
                return NextResponse.json({ message: "Invalid role" }, { status: 400 });
            }

            if (body.role === "admin") {
                return NextResponse.json({ message: "不能將其他使用者升級為管理員" }, { status: 403 });
            }

            if (targetId === user.id) {
                return NextResponse.json({ message: "不能修改自己的權限" }, { status: 400 });
            }

            // Find target role's ID
            const { data: roleRow, error: roleError } = await supabase
                .from("roles")
                .select("id")
                .eq("name", body.role)
                .maybeSingle();
            if (roleError) throw roleError;
            if (!roleRow) {
                return NextResponse.json({ message: "Role not found" }, { status: 400 });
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
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;

        if (targetId === user.id) {
            return NextResponse.json({ message: "不能刪除自己" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // Prevent performing actions on other admins
        const { data: targetRoleData } = await supabase
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", targetId)
            .maybeSingle();

        // @ts-ignore
        const isTargetAdmin = targetRoleData?.roles?.name === "admin";
        if (isTargetAdmin) {
            return NextResponse.json({ message: "不能對其他管理員進行操作" }, { status: 403 });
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
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
