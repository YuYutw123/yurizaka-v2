"use client";

import Button from "@/components/ui/Button";
import { inputClass } from "@/components/ui/fieldStyles";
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
                className="relative z-10 flex flex-col items-center gap-4 bg-white rounded-2xl shadow-2xl px-8 py-8 min-w-[320px] max-w-[90vw] border border-brand-border"
            >
                <h2 className="text-lg font-semibold mb-2 text-brand-text">{postStr.passwordProtected}</h2>
                <input
                    type="password"
                    name="postPassword"
                    placeholder={postStr.passwordPlaceholder}
                    className={inputClass()}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={pending}
                    autoFocus
                />
                <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    loading={pending}
                    type="submit"
                >
                    {pending ? postStr.unlocking : postStr.unlock}
                </Button>
                <p className="text-sm text-brand-muted">{postStr.passwordHint}</p>
                {error && <p className="text-rose-600 text-sm">{error}</p>}
            </form>
        </div>
    );
}
