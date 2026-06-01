"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import "@/styles/globals.css";
import RouteLoadingViewport from "@/components/utils/RouteLoadingViewport";
import { useRouteLoading } from "@/components/utils/RouteLoadingProvider";
import { supabase } from "@/lib/supabaseClient";
import { auth } from "@/lib/strings";

export default function LoginPage() {
    const router = useRouter();
    const { startTransition } = useRouteLoading();
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        let mounted = true;
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!mounted) return;
                if (data?.user) {
                    if (data.user.role === "viewer") {
                        router.replace("/settings");
                    } else {
                        router.replace("/dashboard");
                    }
                } else {
                    setCheckingAuth(false);
                }
            })
            .catch(() => {
                if (mounted) {
                    setCheckingAuth(false);
                }
            });

        return () => {
            mounted = false;
        };
    }, [router]);

    function isLocalOrPrivateHost(hostname: string) {
        const host = hostname.toLowerCase();
        if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;

        // Basic RFC1918 / CGNAT IPv4 checks (only when hostname is an IP literal).
        const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (!m) return false;
        const [a, b] = [Number(m[1]), Number(m[2])];
        if ([a, b].some((n) => Number.isNaN(n))) return false;

        // 10.0.0.0/8
        if (a === 10) return true;
        // 172.16.0.0/12
        if (a === 172 && b >= 16 && b <= 31) return true;
        // 192.168.0.0/16
        if (a === 192 && b === 168) return true;
        // 100.64.0.0/10 (carrier-grade NAT)
        if (a === 100 && b >= 64 && b <= 127) return true;

        return false;
    }

    function getSafePublicOrigin() {
        const env = process.env.NEXT_PUBLIC_SITE_URL?.trim();
        if (env) {
            try {
                const u = new URL(env);
                if (u.protocol === "https:" && !isLocalOrPrivateHost(u.hostname)) {
                    return u.origin;
                }
            } catch {
                // ignore invalid env
            }
        }
        return window.location.origin;
    }

    async function handleGoogleLogin() {
        setError("");
        setIsSubmitting(true);
        try {
            const baseUrl = getSafePublicOrigin();
            const redirectTo = `${baseUrl.replace(/\/$/, "")}/auth/callback`;
            const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo },
            });
            if (error) setError(error.message || auth.googleLoginFailed);
            // On success, browser will redirect away.
        } catch {
            setError(auth.googleLoginFailed);
        } finally {
            // If signInWithOAuth succeeded, we will redirect, so this won't be visible.
            setIsSubmitting(false);
        }
    }

    if (checkingAuth) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-brand-bg">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />
            </main>
        );
    }

    return (
        <RouteLoadingViewport forceLoading={isSubmitting}>
            <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-bg to-white relative overflow-hidden px-4">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/50 blur-3xl" />
                    <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl" />
                </div>

                <section className="relative w-full max-w-sm rounded-2xl border border-brand-border bg-white/80 backdrop-blur-md p-8 shadow-sm hover:shadow-md transition duration-200">
                    <h1 className="text-center text-2xl font-extrabold text-brand-text tracking-tight">{auth.loginTitle}</h1>
                    <p className="mt-2 text-center text-xs text-brand-muted">歡迎登入百合坂，管理您的收藏與設定</p>
                    {error && (
                        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600">
                            {error}
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl border border-brand-border bg-white py-2.5 text-sm text-brand-text hover:bg-pink-50/50 hover:border-pink-300 shadow-sm transition cursor-pointer disabled:opacity-60 font-semibold"
                        disabled={isSubmitting}
                    >
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                        </svg>
                        {auth.loginWithGoogle}
                    </button>
                </section>
            </main>
        </RouteLoadingViewport>
    );
}