"use client";

import { Divider, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { worklist as wlStr } from "@/lib/strings";
import ViewToggle from "@/components/ui/ViewToggle";

type WorklistToolbarProps = {
    searchQuery: string;
    setSearchQuery: (value: string) => void;
    viewMode: "grid" | "list";
    setViewMode: (value: "grid" | "list") => void;
};



export default function WorklistToolbar({
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
}: WorklistToolbarProps) {
    return (
        <div className="mb-4 w-full flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {/* 搜尋框：手機全寬，桌面固定寬 */}
            <TextInput
                leftSection={<IconSearch size={16} />}
                placeholder={wlStr.searchPlaceholder}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.currentTarget.value)}
                className="w-full sm:max-w-[280px]"
                radius="md"
            />

            {/* 排序 + 切換：右側對齊 */}
            <div className="flex items-center ml-2 gap-3 self-end sm:self-auto">

                <Divider orientation="vertical" className="hidden md:flex" color="#f3d5e4" style={{ height: 20, alignSelf: "center" }} />

                <ViewToggle viewMode={viewMode} onChange={setViewMode} listTitle={wlStr.viewList} gridTitle={wlStr.viewGrid} className="ml-1" />
            </div>
        </div>
    );
}