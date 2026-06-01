"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import { books as bookStr } from "@/lib/strings";

interface BookmarkButtonProps {
    bookId: string;
    size?: "sm" | "md";
}

export default function BookmarkButton({ bookId, size = "md" }: BookmarkButtonProps) {
    const router = useRouter();
    const [bookmarked, setBookmarked] = useState(false);
    const [loading, setLoading] = useState(true);
    const [toggling, setToggling] = useState(false);

    useEffect(() => {
        let mounted = true;

        const checkStatus = async () => {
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

        checkStatus();

        return () => {
            mounted = false;
        };
    }, [bookId]);

    const handleToggle = async () => {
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

            if (!res.ok) {
                throw new Error(bookStr.bookmarkFailed);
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
