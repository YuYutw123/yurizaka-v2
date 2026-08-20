"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import { books as bookStr, bookmarks as bmStr } from "@/lib/strings";

interface BookmarkButtonProps {
    bookId: string;
    size?: "sm" | "md";
    isLoggedIn?: boolean;
}

export let globalIsLoggedIn: boolean | null = null;
export let globalAuthPromise: Promise<boolean> | null = null;

export function getGlobalIsLoggedIn(): boolean | null {
    return globalIsLoggedIn;
}

export async function checkIsLoggedIn(): Promise<boolean> {
    if (globalIsLoggedIn !== null) return globalIsLoggedIn;
    if (globalAuthPromise) return globalAuthPromise;

    globalAuthPromise = (async (): Promise<boolean> => {
        try {
            const res = await fetch("/api/auth/me");
            if (res.ok) {
                const data = await res.json();
                globalIsLoggedIn = !!data?.user;
            } else {
                globalIsLoggedIn = false;
            }
        } catch {
            globalIsLoggedIn = false;
        }
        return globalIsLoggedIn;
    })();

    return globalAuthPromise;
}

export default function BookmarkButton({ bookId, size = "md", isLoggedIn }: BookmarkButtonProps): React.ReactElement | null {
    const router = useRouter();
    const [authChecked, setAuthChecked] = useState<boolean>(() => {
        if (isLoggedIn !== undefined) return true;
        if (globalIsLoggedIn !== null) return true;
        return false;
    });
    const [userLoggedIn, setUserLoggedIn] = useState<boolean>(() => {
        if (isLoggedIn !== undefined) return isLoggedIn;
        if (globalIsLoggedIn !== null) return globalIsLoggedIn;
        return false;
    });
    const [bookmarked, setBookmarked] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(true);
    const [toggling, setToggling] = useState<boolean>(false);

    useEffect(() => {
        let mounted = true;

        const init = async (): Promise<void> => {
            let loggedIn = userLoggedIn;
            if (!authChecked) {
                loggedIn = await checkIsLoggedIn();
                if (mounted) {
                    setUserLoggedIn(loggedIn);
                    setAuthChecked(true);
                }
            }

            if (!loggedIn) {
                if (mounted) {
                    setLoading(false);
                }
                return;
            }

            try {
                const res = await fetch(`/api/books/bookmarks?bookId=${bookId}`);
                if (res.ok) {
                    const data = await res.json();
                    if (mounted) {
                        setBookmarked(data.bookmarked);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch bookmark status", err);
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        init();

        return () => {
            mounted = false;
        };
    }, [bookId, authChecked, userLoggedIn]);

    const handleToggle = async (): Promise<void> => {
        if (toggling) return;
        setToggling(true);

        try {
            const res = await fetch("/api/books/bookmarks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ bookId }),
            });

            if (res.status === 401) {
                router.push("/login");
                return;
            }

            if (res.status === 409) {
                alert(bmStr.removeFromListsFirst);
                return;
            }

            if (!res.ok) {
                throw new Error(bookStr.bookmarkFailed || "收藏操作失敗");
            }

            const data = await res.json();
            setBookmarked(data.bookmarked);
        } catch (err) {
            console.error("Failed to toggle bookmark", err);
            alert(bookStr.bookmarkOpFailed);
        } finally {
            setToggling(false);
        }
    };

    if (authChecked && !userLoggedIn) {
        return null;
    }

    if (loading) {
        return (
            <div className={`flex items-center justify-center rounded-full border border-pink-100 bg-white shadow-sm ${
                size === "sm" ? "h-8 w-8" : "h-10 w-10"
            }`}>
                <div className={`animate-spin rounded-full border-2 border-pink-200 border-t-pink-500 ${
                    size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
                }`} />
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            className={`inline-flex items-center justify-center rounded-full border shadow-sm transition hover:scale-110 duration-200 cursor-pointer disabled:opacity-60 ${
                size === "sm" ? "h-8 w-8" : "h-10 w-10"
            } ${
                bookmarked
                    ? "border-pink-300 bg-pink-50 text-pink-600"
                    : "border-pink-200 bg-white text-pink-400 hover:text-pink-500 hover:border-pink-200"
            }`}
            title={bookmarked ? bookStr.unbookmark : bookStr.bookmark}
        >
            {bookmarked ? (
                <BookmarkIcon className={size === "sm" ? "w-4 h-4" : "w-5 h-5"} />
            ) : (
                <BookmarkBorderIcon className={size === "sm" ? "w-4 h-4" : "w-5 h-5"} />
            )}
        </button>
    );
}

