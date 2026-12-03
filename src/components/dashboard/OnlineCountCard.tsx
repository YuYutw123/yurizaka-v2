"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { ONLINE_CHANNEL } from "@/lib/siteStats";
import { dashboard as dashStr } from "@/lib/strings";

/** 目前在線人數：只監聽頁尾 SiteStats 使用的 Presence 頻道，自己不加入，所以不會把後台算進去 */
export default function OnlineCountCard() {
    const [online, setOnline] = useState<number | null>(null);

    useEffect(() => {
        const channel = supabase.channel(ONLINE_CHANNEL);
        channel
            .on("presence", { event: "sync" }, () => setOnline(Object.keys(channel.presenceState()).length))
            .subscribe((status) => {
                if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setOnline(null);
            });
        return () => {
            void supabase.removeChannel(channel);
        };
    }, []);

    return (
        <div className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm hover:shadow-md transition duration-200" aria-live="polite">
            <p className="text-sm text-[#8c7382]">{dashStr.onlineCount}</p>
            <p className="mt-2 text-3xl font-semibold text-[#2d1c26]">{online ?? "—"}</p>
            <p className="mt-3 text-sm text-[#6b5462]">{dashStr.onlineCountDesc}</p>
        </div>
    );
}
