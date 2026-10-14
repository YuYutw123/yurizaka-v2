"use client";

import { Badge, createTheme, MantineProvider } from "@mantine/core";
import { CustomDialogProvider } from "./CustomDialogProvider";
import "@mantine/core/styles.css";
import React from "react";

/**
 * 全站 Mantine 主題。圓角規則（與 Tailwind 對應）：
 *   - 卡片 / 區塊容器：16px（rounded-2xl）
 *   - 卡片內的控制項（按鈕、輸入框、Checkbox、Badge、縮圖）：8px（rounded-lg ＝ Mantine "md"）
 */
const theme = createTheme({
    primaryColor: "pink",
    defaultRadius: "md",
    components: {
        // Badge 預設是膠囊形，統一改為 8px 圓角
        Badge: Badge.extend({ defaultProps: { radius: "md" } }),
    },
});

export function MantineWrapper({ children }: { children: React.ReactNode }) {
    return (
        <MantineProvider theme={theme}>
            <CustomDialogProvider>{children}</CustomDialogProvider>
        </MantineProvider>
    );
}
