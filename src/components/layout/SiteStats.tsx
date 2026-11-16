"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { ONLINE_CHANNEL, VISITOR_ID_STORAGE_KEY } from "@/lib/siteStats";
import { footer as footerStr } from "@/lib/strings";

/** 同一次頁面載入只回報一次造訪（開發模式下 effect 會執行兩次） */
let visitRequest: Promise<number | null> | null = null;

function reportVisit(): Promise<number | null> {
    visitRequest ??= fetch("/api/site-views", { method: "POST" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { total?: number } | null) => (typeof data?.total === "number" ? data.total : null))
        .catch(() => null);
    return visitRequest;
}

/** 匿名訪客代碼：存在瀏覽器裡，同一個瀏覽器開多個分頁只算一人在線；不會送到我們的資料庫 */
function getVisitorId(): string {
    const create = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    try {
        const saved = localStorage.getItem(VISITOR_ID_STORAGE_KEY);
        if (saved) return saved;
        const id = create();
        localStorage.setItem(VISITOR_ID_STORAGE_KEY, id);
        return id;
    } catch {
        // localStorage 不可用（例如隱私模式）時每個分頁各算一人
        return create();
    }
}

/** 頁尾的在線人數與網站瀏覽人次 */
export default function SiteStats() {
    const [total, setTotal] = useState<number | null>(null);
    const [online, setOnline] = useState<number | null>(null);

    useEffect(() => {
        let active = true;
        reportVisit().then((value) => {
            if (active) setTotal(value);
        });
        return () => {
            active = false;
        };
    }, []);

    // 在線人數：用 Supabase Realtime Presence，每個訪客加入同一個頻道，人數＝頻道裡不同訪客的數量
    useEffect(() => {
        const channel = supabase.channel(ONLINE_CHANNEL, { config: { presence: { key: getVisitorId() } } });
        channel
            .on("presence", { event: "sync" }, () => setOnline(Object.keys(channel.presenceState()).length))
            .subscribe((status) => {
                if (status === "SUBSCRIBED") void channel.track({ joined_at: Date.now() });
                // 連線失敗或中斷時不顯示過期的數字
                else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setOnline(null);
            });
        return () => {
            void supabase.removeChannel(channel);
        };
    }, []);

    return (
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 md:justify-end" aria-live="polite">
            {online !== null && (
                <span className="flex items-center gap-1.5">
                    {footerStr.onlineCount(online)}
                </span>
            )}
            <span>{total === null ? footerStr.viewCountLoading : footerStr.viewCount(total)}</span>
        </p>
    );
}
