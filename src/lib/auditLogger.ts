import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors } from "@/lib/strings";
import { STORAGE_TARGET_TYPE } from "@/lib/auditTargets";

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

export async function writeAuditLog(
  userId: string | null,
  actionType: AuditAction,
  targetType: string,
  targetId: string,
  beforeData: unknown = null,
  afterData: unknown = null
) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("logs").insert({
    user_id: userId,
    action_type: actionType,
    target_type: targetType,
    target_id: targetId,
    before_data: beforeData,
    after_data: afterData
  });

  if (error) {
    console.error("Failed to write audit log:", error);
  }
}

export async function rollbackAuditLog(logId: string) {
  const supabase = getSupabaseAdmin();
  const { data: log, error: fetchError } = await supabase
    .from("logs")
    .select("*")
    .eq("id", logId)
    .single();

  if (fetchError || !log) {
    throw new Error("Log not found");
  }

  const { action_type, target_type, target_id, before_data } = log;
  const tableName = target_type;

  // Storage 檔案刪除後無法還原（只保留紀錄）
  if (target_type === STORAGE_TARGET_TYPE) {
    throw new Error(apiErrors.storageRollbackUnsupported);
  }

  let rollbackError = null;

  if (tableName === 'user_roles') {
    // For user_roles, target_id is user_id, since there is no standard single-column id PK
    if (action_type === 'CREATE') {
      const { error } = await supabase.from(tableName).delete().eq("user_id", target_id);
      rollbackError = error;
    } else if (action_type === 'UPDATE') {
      if (!before_data) throw new Error("No before_data available for rollback");
      const { error } = await supabase.from(tableName).update({ role_id: before_data.role_id }).eq("user_id", target_id);
      rollbackError = error;
    } else if (action_type === 'DELETE') {
      if (!before_data) throw new Error("No before_data available for rollback");
      const { error } = await supabase.from(tableName).insert({ user_id: target_id, role_id: before_data.role_id });
      rollbackError = error;
    }
  } else {
    if (action_type === 'CREATE') {
      // Revert CREATE -> DELETE (Hard delete to undo insertion)
      const { error } = await supabase.from(tableName).delete().eq("id", target_id);
      rollbackError = error;
    } else if (action_type === 'UPDATE') {
      // Revert UPDATE -> UPDATE with before_data
      if (!before_data) throw new Error("No before_data available for rollback");
      const { error } = await supabase.from(tableName).update(before_data).eq("id", target_id);
      rollbackError = error;
    } else if (action_type === 'DELETE') {
      // Revert DELETE -> For soft deletes, we set deleted_at back to null or its previous state
      // We assume soft deletes are used in this system (e.g. books, articles, carousels)
      if (!before_data) throw new Error("No before_data available for rollback");
      
      // Check if the record actually exists and was soft deleted, or if it was hard deleted
      const { data: existingData } = await supabase.from(tableName).select("id").eq("id", target_id).single();
      
      if (existingData) {
        // It exists, so it was a soft delete. Restore deleted_at to null
        const { error } = await supabase.from(tableName).update({ deleted_at: null }).eq("id", target_id);
        rollbackError = error;
      } else {
        // It was hard deleted, so re-insert before_data
        const { error } = await supabase.from(tableName).insert(before_data);
        rollbackError = error;
      }
    }
  }

  if (rollbackError) {
    throw new Error("Rollback failed: " + rollbackError.message);
  }

  return true;
}
