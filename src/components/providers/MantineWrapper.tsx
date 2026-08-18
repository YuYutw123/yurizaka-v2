"use client";

import { MantineProvider } from "@mantine/core";
import { CustomDialogProvider } from "./CustomDialogProvider";
import "@mantine/core/styles.css";
import React from "react";

export function MantineWrapper({ children }: { children: React.ReactNode }) {
    return (
        <MantineProvider>
            <CustomDialogProvider>{children}</CustomDialogProvider>
        </MantineProvider>
    );
}
