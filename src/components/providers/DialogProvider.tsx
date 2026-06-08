"use client";

import React, { createContext, useContext, useState } from "react";
import { Modal, Button, Text, Group } from "@mantine/core";
import { IconInfoCircle, IconAlertTriangle } from "@tabler/icons-react";
import { common as commonStr } from "@/lib/strings";

interface DialogConfig {
    title?: string;
    message: string;
    type: "alert" | "confirm";
    resolve: (value: boolean) => void;
}

interface DialogContextType {
    alert: (message: string, title?: string) => Promise<boolean>;
    confirm: (message: string, title?: string) => Promise<boolean>;
}

const DialogContext = createContext<DialogContextType | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
    const [opened, setOpened] = useState(false);
    const [config, setConfig] = useState<DialogConfig | null>(null);

    const alert = (message: string, title?: string): Promise<boolean> => {
        return new Promise((resolve) => {
            setConfig({
                title: title || commonStr.confirm,
                message,
                type: "alert",
                resolve,
            });
            setOpened(true);
        });
    };

    const confirm = (message: string, title?: string): Promise<boolean> => {
        return new Promise((resolve) => {
            setConfig({
                title: title || commonStr.confirm,
                message,
                type: "confirm",
                resolve,
            });
            setOpened(true);
        });
    };

    const handleClose = (value: boolean) => {
        setOpened(false);
        if (config) {
            config.resolve(value);
        }
    };

    return (
        <DialogContext.Provider value={{ alert, confirm }}>
            {children}
            <Modal
                opened={opened}
                onClose={() => handleClose(false)}
                withCloseButton={false}
                centered
                radius="lg"
                padding="xl"
                overlayProps={{
                    backgroundOpacity: 0.4,
                    blur: 6,
                }}
                styles={{
                    content: {
                        backgroundColor: "#ffffff",
                        border: "1px solid #f3d5e4",
                        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                    },
                }}
            >
                <div className="flex flex-col items-center text-center space-y-5">
                    {/* Icon section */}
                    <div className="flex items-center justify-center w-12 h-12">
                        {config?.type === "confirm" ? (
                            <IconAlertTriangle size={24} color="#ec4899" stroke={1.5} />
                        ) : (
                            <IconInfoCircle size={24} color="#ec4899" stroke={1.5} />
                        )}
                    </div>

                    <div className="space-y-2">
                        {config?.title && (
                            <h3 className="text-lg font-bold text-[#2d1c26] tracking-tight">
                                {config.title}
                            </h3>
                        )}
                        <Text size="sm" c="#6b5462" className="leading-relaxed whitespace-pre-line text-sm max-w-xs">
                            {config?.message}
                        </Text>
                    </div>

                    <Group justify="center" gap="sm" className="w-full pt-2">
                        {config?.type === "confirm" && (
                            <Button
                                variant="subtle"
                                onClick={() => handleClose(false)}
                                radius="xl"
                                size="sm"
                                styles={{
                                    root: {
                                        color: "#6b5462",
                                        "&:hover": {
                                            backgroundColor: "#f9eef4",
                                        }
                                    }
                                }}
                                className="flex-1 max-w-[120px] text-[#6b5462] hover:bg-[#f9eef4] transition"
                            >
                                {commonStr.cancel}
                            </Button>
                        )}
                        <Button
                            onClick={() => handleClose(true)}
                            radius="xl"
                            size="sm"
                            styles={{
                                root: {
                                    backgroundColor: "#ec4899",
                                    "&:hover": {
                                        backgroundColor: "#db2777",
                                    }
                                }
                            }}
                            className="flex-1 max-w-[120px] bg-[#ec4899] hover:bg-[#db2777] text-white transition font-semibold"
                        >
                            {commonStr.confirm}
                        </Button>
                    </Group>
                </div>
            </Modal>
        </DialogContext.Provider>
    );
}

export function useDialog() {
    const context = useContext(DialogContext);
    if (!context) {
        throw new Error("useDialog must be used within a DialogProvider");
    }
    return context;
}
