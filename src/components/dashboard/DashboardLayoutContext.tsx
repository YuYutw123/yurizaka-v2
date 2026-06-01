"use client";

import { createContext, useContext } from "react";

export type DashboardLayoutContextValue = {
    sidebarOffset: number;
    isCollapsed: boolean;
};

export const DashboardLayoutContext = createContext<DashboardLayoutContextValue | null>(
    null
);

export function useDashboardLayout() {
    const ctx = useContext(DashboardLayoutContext);
    return ctx ?? { sidebarOffset: 0, isCollapsed: false };
}