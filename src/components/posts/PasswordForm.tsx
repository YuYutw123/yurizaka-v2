"use client";

import { useState } from "react";
import { posts as postStr } from "@/lib/strings";

export default function PasswordForm({ slug }: { slug: string }) {
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setPending(true);
        try {
            const response = await fetch("/api/posts/unlock", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ slug, password }),
            });

            if (response.ok) {
                window.location.replace(window.location.pathname);
                return;
            }

            const data = (await response.json().catch(() => null)) as
                | { message?: string }
                | null;
            setError(data?.message || postStr.passwordWrong);
        } catch {
            setError(postStr.unlockFailed);
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* 背景 overlay + blur */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true"></div>
            {/* 彈窗 */}
            <form
                onSubmit={handleSubmit}
                className="relative z-10 flex flex-col items-center gap-4 bg-white rounded-2xl shadow-2xl px-8 py-8 min-w-[320px] max-w-[90vw] border border-pale-200"
                style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.18)" }}
            >
                <h2 className="text-lg font-semibold mb-2 text-pale-900">{postStr.passwordProtected}</h2>
                <input
                    type="password"
                    name="postPassword"
                    placeholder={postStr.passwordPlaceholder}
                    className="rounded-lg border border-pale-200 px-3 py-2 w-full"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={pending}
                    autoFocus
                />
                <button
                    type="submit"
                    className="rounded-lg bg-pale-800 text-white px-6 py-2 hover:bg-pale-700 w-full"
                    disabled={pending}
                >
                    {pending ? postStr.unlocking : postStr.unlock}
                </button>
                <p className="text-sm text-pale-500">{postStr.passwordHint}</p>
                {error && <p className="text-red-500 text-sm">{error}</p>}
            </form>
        </div>
    );
}
