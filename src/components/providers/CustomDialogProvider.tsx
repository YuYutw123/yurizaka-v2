"use client";

import React, { createContext, useContext, useState, useRef } from "react";
import { Modal, Button, Text, Group } from "@mantine/core";
import { common as commonStr } from "@/lib/strings";

/** 高於 Mantine Modal 的預設層級（200），低於通知（400） */
const DIALOG_Z_INDEX = 300;

interface CustomDialogContextType {
    alert: (message: string, title?: string) => Promise<void>;
    confirm: (message: string, title?: string) => Promise<boolean>;
}

const CustomDialogContext = createContext<CustomDialogContextType | null>(null);

export function useCustomDialog() {
    const context = useContext(CustomDialogContext);
    if (!context) {
        throw new Error("useCustomDialog must be used within a CustomDialogProvider");
    }
    return context;
}

export function CustomDialogProvider({ children }: { children: React.ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [type, setType] = useState<"alert" | "confirm">("alert");

    const resolveRef = useRef<((value?: boolean) => void) | null>(null);

    const alert = (message: string, title?: string): Promise<void> => {
        setTitle(title || commonStr.dialogAlertTitle);
        setMessage(message);
        setType("alert");
        setIsOpen(true);
        return new Promise<void>((resolve) => {
            resolveRef.current = resolve as unknown as (value?: boolean) => void;
        });
    };

    const confirm = (message: string, title?: string): Promise<boolean> => {
        setTitle(title || commonStr.dialogConfirmTitle);
        setMessage(message);
        setType("confirm");
        setIsOpen(true);
        return new Promise<boolean>((resolve) => {
            resolveRef.current = resolve as unknown as (value?: boolean) => void;
        });
    };

    const handleClose = (value: boolean) => {
        setIsOpen(false);
        if (resolveRef.current) {
            resolveRef.current(value);
            resolveRef.current = null;
        }
    };

    return (
        <CustomDialogContext.Provider value={{ alert, confirm }}>
            {children}
            <Modal
                opened={isOpen}
                onClose={() => handleClose(false)}
                title={<Text fw={700} size="lg" c="#2d1c26">{title}</Text>}
                centered
                radius="md"
                padding="md"
                // 確認 / 提示視窗可能從其他 Modal 裡開啟，層級要高於一般 Modal（Mantine 預設 200）才不會被蓋住
                zIndex={DIALOG_Z_INDEX}
                styles={{
                    header: {
                        borderBottom: "1px solid #f3d5e4",
                        paddingBottom: "12px",
                        marginBottom: "16px",
                    },
                    content: {
                        border: "1px solid #f3d5e4",
                        boxShadow: "0 10px 30px rgba(244, 114, 182, 0.1)",
                    }
                }}
            >
                <div className="py-2">
                    <Text size="sm" c="#6b5462" style={{ lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                        {message}
                    </Text>
                </div>

                <Group justify="flex-end" mt="xl" gap="md">
                    {type === "confirm" && (
                        <Button
                            variant="subtle"
                            color="gray"
                            onClick={() => handleClose(false)}
                        >
                            {commonStr.cancel}
                        </Button>
                    )}
                    <Button
                        color="pink"
                        onClick={() => handleClose(true)}
                        style={{
                            backgroundColor: "#ec4899",
                        }}
                    >
                        {commonStr.confirm}
                    </Button>
                </Group>
            </Modal>
        </CustomDialogContext.Provider>
    );
}
