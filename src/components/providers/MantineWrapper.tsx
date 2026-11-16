"use client";

import {
    Autocomplete,
    Badge,
    Button,
    createTheme,
    type MantineColorSchemeManager,
    MantineProvider,
    MultiSelect,
    NumberInput,
    Pagination,
    PasswordInput,
    Select,
    Textarea,
    TextInput,
} from "@mantine/core";
import { CustomDialogProvider } from "./CustomDialogProvider";
import "@mantine/core/styles.css";
import React from "react";

/** 按鈕與輸入框圓角，對應 Tailwind rounded-xl（與 components/ui/Button 相同） */
const CONTROL_RADIUS = "0.75rem";

/**
 * 全站 Mantine 主題。圓角規則（與 Tailwind 對應，詳見 AGENTS.md §3.3.1）：
 *   - 卡片 / 區塊容器：16px（rounded-2xl）
 *   - 按鈕、輸入框、下拉選單：12px（rounded-xl）
 *   - 標籤（Badge / Chip）、數量：膠囊形（rounded-full）
 *   - 卡片內的小元素（Checkbox、縮圖）：8px（rounded-lg ＝ Mantine "md"）
 */
const theme = createTheme({
    primaryColor: "pink",
    defaultRadius: "md",
    components: {
        Badge: Badge.extend({ defaultProps: { radius: "xl" } }),
        Button: Button.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        TextInput: TextInput.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        Textarea: Textarea.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        Select: Select.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        MultiSelect: MultiSelect.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        Autocomplete: Autocomplete.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        NumberInput: NumberInput.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        PasswordInput: PasswordInput.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
        Pagination: Pagination.extend({ defaultProps: { radius: CONTROL_RADIUS } }),
    },
});

/**
 * 網站只有淺色主題，所以不從 localStorage 讀取、也不寫入色彩模式。
 * 預設的 manager 會讀 `mantine-color-scheme-value`（同一個網址上別的專案可能存過 dark / auto），
 * 即使 forceColorScheme 最後會改回 light，也會先以舊值渲染一次而閃出深色。
 */
const lightOnlyManager: MantineColorSchemeManager = {
    get: () => "light",
    set: () => {},
    subscribe: () => {},
    unsubscribe: () => {},
    clear: () => {},
};

export function MantineWrapper({ children }: { children: React.ReactNode }) {
    return (
        // 固定淺色：不跟隨瀏覽器或作業系統的深色模式
        <MantineProvider theme={theme} forceColorScheme="light" colorSchemeManager={lightOnlyManager}>
            <CustomDialogProvider>{children}</CustomDialogProvider>
        </MantineProvider>
    );
}
