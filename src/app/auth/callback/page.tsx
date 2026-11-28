"use client";

import Button from "@/components/ui/Button";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "@/styles/globals.css";
import RouteLoadingViewport from "@/components/utils/RouteLoadingViewport";
import { supabase } from "@/lib/supabaseClient";
import { auth as authStr } from "@/lib/strings";

export default function AuthCallbackPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string>("");
    const [isLoading, setIsLoading] = useState(true);

    const code = useMemo(() => searchParams.get("code"), [searchParams]);
    const oauthError = useMemo(() => searchParams.get("error"), [searchParams]);
    const oauthErrorDescription = useMemo(
        () => searchParams.get("error_description"),
        [searchParams]
    );

    useEffect(() => {
        let cancelled = false;

        async function run() {
            async function mintDashboardSession(accessToken: string) {
                const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ access_token: accessToken }),
                });

                if (cancelled) return;

                if (res.ok) {
                    const payload = await res.json().catch(() => null);
                    if (payload?.role === "viewer") {
                        window.location.href = "/";
                    } else {
                        window.location.href = "/dashboard";
                    }
                    return;
                }

                const payload = await res.json().catch(() => null);
                setError(payload?.message || authStr.noDashboardPermission);

                await supabase.auth.signOut();
                await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);

                setIsLoading(false);
            }

            if (oauthError) {
                setError(oauthErrorDescription || oauthError || authStr.googleLoginFailed);
                setIsLoading(false);
                return;
            }

            // If a session already exists (e.g. resumed state), use it.
            const existing = await supabase.auth.getSession();
            if (cancelled) return;
            const existingAccessToken = existing.data.session?.access_token;
            if (existingAccessToken) {
                await mintDashboardSession(existingAccessToken);
                return;
            }

            // Some OAuth flows may return tokens in the URL hash (implicit flow)
            // while PKCE returns a `?code=` query param.
            if (!code && typeof window !== "undefined") {
                const hash = window.location.hash?.replace(/^#/, "") ?? "";
                const hashParams = new URLSearchParams(hash);
                const access_token = hashParams.get("access_token");
                const refresh_token = hashParams.get("refresh_token");

                if (access_token) {
                    const { data, error } = await supabase.auth.setSession({
                        access_token,
                        refresh_token: refresh_token || "",
                    });

                    if (cancelled) return;

                    if (error) {
                        setError(error.message || authStr.googleLoginFailed);
                        setIsLoading(false);
                        return;
                    }

                    const accessToken = data.session?.access_token;
                    if (!accessToken) {
                        setError(authStr.noSession);
                        setIsLoading(false);
                        return;
                    }

                    await mintDashboardSession(accessToken);
                    return;
                }
            }

            if (!code) {
                setError(authStr.missingCode);
                setIsLoading(false);
                return;
            }

            // Exchange code -> session in the browser (needs PKCE verifier from storage)
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (cancelled) return;

            if (error) {
                const msg = error.message || authStr.googleLoginFailed;
                // Technical details (PKCE / redirect URL) are for the console only, not for visitors.
                console.error("[auth/callback] exchangeCodeForSession failed:", msg, "origin:", window.location.origin);
                setError(
                    msg.includes("PKCE code verifier not found") ? authStr.pkceMissing : authStr.googleLoginFailed
                );
                setIsLoading(false);
                return;
            }

            const accessToken = data.session?.access_token;
            if (!accessToken) {
                setError(authStr.noSession);
                setIsLoading(false);
                return;
            }

            await mintDashboardSession(accessToken);
        }

        run();
        return () => {
            cancelled = true;
        };
    }, [code, oauthError, oauthErrorDescription, router]);

    return (
        <RouteLoadingViewport forceLoading={isLoading}>
            <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-bg to-white relative overflow-hidden px-4">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/50 blur-3xl" />
                    <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl" />
                </div>

                <section className="relative w-full max-w-sm rounded-2xl border border-brand-border bg-white/80 backdrop-blur-md p-8 shadow-sm hover:shadow-md transition duration-200">
                    <h1 className="text-center text-2xl font-extrabold text-brand-text tracking-tight">
                        {authStr.callbackTitle}
                    </h1>
                    {error ? (
                        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600">
                            {error}
                        </div>
                    ) : (
                        <p className="mt-2 text-center text-xs text-brand-muted">{authStr.callbackDesc}</p>
                    )}
                    <Button
                        size="md"
                        fullWidth
                        className="mt-6 text-brand-text!"
                        onClick={() => router.replace("/login")}
                    >
                        {authStr.backToLogin}
                    </Button>
                </section>
            </main>
        </RouteLoadingViewport>
    );
}
