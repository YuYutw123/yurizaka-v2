"use client";

import { useState } from "react";
import { Tabs } from "@mantine/core";
import UsersTab from "./users/UsersTab";
import CommentsTab from "./users/CommentsTab";
import BooklistsTab from "./users/BooklistsTab";
import { dashboard as dashStr } from "@/lib/strings";

interface DashboardUserManagerProps {
    currentUserId?: string;
}

export default function DashboardUserManager({ currentUserId }: DashboardUserManagerProps) {
    const [activeTab, setActiveTab] = useState<string | null>("users");

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-brand-text">{dashStr.users.pageTitle}</h1>
                    <p className="text-sm text-brand-soft mt-1">{dashStr.users.pageDesc}</p>
                </div>
            </div>

            <Tabs value={activeTab} onChange={setActiveTab} color="pink" variant="outline" radius="md">
                <Tabs.List className="bg-white rounded-t-xl px-2 pt-2 border-b-0">
                    <Tabs.Tab value="users" className="font-semibold">
                        {dashStr.users.tabs.users}
                    </Tabs.Tab>
                    <Tabs.Tab value="comments" className="font-semibold">
                        {dashStr.users.tabs.comments}
                    </Tabs.Tab>
                    <Tabs.Tab value="booklists" className="font-semibold">
                        {dashStr.users.tabs.booklists}
                    </Tabs.Tab>
                </Tabs.List>

                {/* 各分頁只在啟用時抓資料，切換回來時保留分頁與排序狀態 */}
                <div className="mt-4 bg-white p-4">
                    <Tabs.Panel value="users">
                        <UsersTab active={activeTab === "users"} currentUserId={currentUserId} />
                    </Tabs.Panel>
                    <Tabs.Panel value="comments">
                        <CommentsTab active={activeTab === "comments"} />
                    </Tabs.Panel>
                    <Tabs.Panel value="booklists">
                        <BooklistsTab active={activeTab === "booklists"} />
                    </Tabs.Panel>
                </div>
            </Tabs>
        </div>
    );
}
