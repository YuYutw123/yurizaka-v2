"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "@/styles/globals.css";
import { settings as settingsStr } from "@/lib/strings";

export default function SettingsPage() {
    const [user, setUser] = useState<{ id: string; username: string; email: string; role: string; is_suspended?: boolean } | null>(null);
    const [usernameInput, setUsernameInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const router = useRouter();

    useEffect(() => {
        let mounted = true;
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!mounted) return;
                if (data?.user) {
                    setUser(data.user);
                    setUsernameInput(data.user.username || "");
                } else {
                    router.replace("/login");
                }
                setLoading(false);
            })
            .catch(() => {
                if (!mounted) return;
                router.replace("/login");
                setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (user?.is_suspended) return;
        
        if (!usernameInput.trim()) {
            setMessage({ type: "error", text: settingsStr.errors.nameEmpty });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            const res = await fetch("/api/users/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: usernameInput.trim() }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || data.error || settingsStr.errors.saveFailed);
            }

            setMessage({ type: "success", text: settingsStr.saveSuccess });
            setUser(data.user);
        } catch (err: unknown) {
            setMessage({ type: "error", text: (err as Error).message || settingsStr.errors.unknownError });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-pink-300 border-t-pink-600" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold text-[#2d1c26] mb-6">{settingsStr.pageTitle}</h1>

            <div className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-[0_4px_20px_rgba(244,114,182,0.06)]">
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                    <div>
                        <label className="block text-sm font-semibold text-[#6b5462] mb-2">
                            {settingsStr.email}
                        </label>
                        <input
                            type="text"
                            value={user?.email || ""}
                            disabled
                            className="w-full rounded-xl border border-[#f3d5e4]/60 bg-[#fffbfe] px-4 py-2.5 text-[#a48a99] cursor-not-allowed text-sm"
                        />
                        <p className="mt-1 text-xs text-[#a48a99]">{settingsStr.emailCannotChange}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-[#6b5462] mb-2">
                            {settingsStr.role}
                        </label>
                        <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700">
                                {user?.role === "admin"
                                    ? settingsStr.roles.admin
                                    : user?.role === "editor"
                                    ? settingsStr.roles.editor
                                    : user?.role === "author"
                                    ? settingsStr.roles.author
                                    : settingsStr.roles.viewer}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="username" className="block text-sm font-semibold text-[#6b5462] mb-2">
                            {settingsStr.displayName}
                        </label>
                        <input
                            id="username"
                            type="text"
                            value={usernameInput}
                            onChange={(e) => setUsernameInput(e.target.value)}
                            placeholder={settingsStr.displayNamePlaceholder}
                            disabled={user?.is_suspended}
                            className="w-full rounded-xl border border-[#f3d5e4] bg-white px-4 py-2.5 text-[#2d1c26] text-sm placeholder-[#c8b2c0] focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500 transition duration-200 disabled:opacity-60 disabled:bg-[#fffbfe] disabled:cursor-not-allowed"
                        />
                    </div>

                    {message && (
                        <div
                            className={`rounded-xl px-4 py-3 text-sm font-medium ${
                                message.type === "success"
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                    : "bg-rose-50 text-rose-800 border border-rose-200"
                            }`}
                        >
                            {message.text}
                        </div>
                    )}

                    <div className="flex justify-end mt-4">
                        <button
                            type="submit"
                            disabled={saving || user?.is_suspended}
                            className="rounded-full bg-pink-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {saving ? settingsStr.saving : settingsStr.save}
                        </button>
                    </div>
                </form>
            </div>

            {user?.is_suspended && (
                <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-red-800 mb-2 flex items-center gap-2">
                        ⚠️ 帳號已停權
                    </h2>
                    <p className="text-sm text-red-700 leading-relaxed">
                        您的帳號目前已被系統管理員停權。在此期間，您將無法修改個人設定、發佈留言或管理公開書單。若有任何疑問，請聯繫系統管理員。
                    </p>
                </div>
            )}
        </div>
    );
}
