"use client";

import { Modal } from "@mantine/core";
import Button from "@/components/ui/Button";
import { common as commonStr } from "@/lib/strings";

type ConfirmModalProps = {
    opened: boolean;
    title: string;
    message: string;
    /** 確認鈕文字；預設為「確認」 */
    confirmLabel?: string;
    /** 危險操作（刪除等）用紅色確認鈕 */
    danger?: boolean;
    /** 送出中：確認鈕顯示載入並鎖住視窗，避免重複送出 */
    loading?: boolean;
    /** 操作失敗的訊息，顯示在視窗內 */
    error?: string;
    onConfirm: () => void;
    onClose: () => void;
};

/** 統一的確認視窗，取代瀏覽器內建的 confirm() */
export default function ConfirmModal({ opened, title, message, confirmLabel, danger = false, loading = false, error, onConfirm, onClose }: ConfirmModalProps) {
    return (
        <Modal
            opened={opened}
            onClose={() => {
                if (!loading) onClose();
            }}
            title={title}
            centered
            classNames={{ title: "font-bold! text-brand-text!" }}
        >
            <div className="flex flex-col gap-4">
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-brand-muted">{message}</p>
                {error && (
                    <p role="alert" className="text-sm text-rose-600">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button className="shadow-none!" onClick={onClose} disabled={loading}>
                        {commonStr.cancel}
                    </Button>
                    <Button variant={danger ? "danger" : "primary"} className="shadow-none!" loading={loading} onClick={onConfirm}>
                        {confirmLabel ?? commonStr.confirm}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
