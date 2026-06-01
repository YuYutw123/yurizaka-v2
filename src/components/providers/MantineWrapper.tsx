"use client";

import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import React from "react";

export function MantineWrapper({ children }: { children: React.ReactNode }) {
    return <MantineProvider>{children}</MantineProvider>;
}
