"use client";

import { useCallback } from "react";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { readApiError } from "./useAdminList";
import { dashboard as dashStr } from "@/lib/strings";

/** 停權 / 解除停權使用者，三個分頁共用。成功後呼叫 onDone 重新整理資料。 */
export function useSuspendUser(onDone: () => void) {
    const dialog = useCustomDialog();

    return useCallback(
        async (userId: string, currentlySuspended: boolean) => {
            if (!(await dialog.confirm(dashStr.users.confirm.suspend(currentlySuspended)))) return;
            try {
                const res = await fetch(`/api/admin/users/${userId}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ is_suspended: !currentlySuspended }),
                });
                if (res.ok) onDone();
                else await dialog.alert((await readApiError(res)) || dashStr.users.actions.opFailed);
            } catch {
                await dialog.alert(dashStr.users.actions.opFailed);
            }
        },
        [dialog, onDone],
    );
}
